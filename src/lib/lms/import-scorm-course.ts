import type { SupabaseClient } from "@supabase/supabase-js";
import {
  outlineDepth,
  outlineLeaves,
  parseScormZip,
  scormMediaUrl,
  type ParsedScormPackage,
  type ScormOutlineNode,
} from "@/lib/lms/scorm-package";
import type { CourseBuilderSnapshot } from "@/types/course-builder";

export const SCORM_BUCKET = "scorm-packages";

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function scormSubchapter(node: ScormOutlineNode, fallbackLaunch: string) {
  return {
    id: crypto.randomUUID(),
    title: node.title || "Module SCORM",
    duration: "",
    type: "interactive_game" as const,
    kind: "scorm",
    mediaUrl: scormMediaUrl(node.href || fallbackLaunch),
  };
}

export function outlineToBuilderSections(
  nodes: ScormOutlineNode[],
  fallbackTitle: string,
  fallbackLaunch: string,
): CourseBuilderSnapshot["sections"] {
  const fallbackSub = {
    id: crypto.randomUUID(),
    title: fallbackTitle,
    duration: "",
    type: "interactive_game" as const,
    kind: "scorm",
    mediaUrl: scormMediaUrl(fallbackLaunch),
  };
  if (!nodes.length) {
    return [
      {
        id: crypto.randomUUID(),
        title: "Contenu",
        chapters: [
          {
            id: crypto.randomUUID(),
            title: fallbackTitle,
            duration: "",
            type: "text",
            subchapters: [fallbackSub],
          },
        ],
      },
    ];
  }
  const depth = outlineDepth(nodes);
  if (depth <= 1) {
    return [
      {
        id: crypto.randomUUID(),
        title: "Contenu",
        chapters: [
          {
            id: crypto.randomUUID(),
            title: fallbackTitle,
            duration: "",
            type: "text",
            subchapters: nodes.map((node) => scormSubchapter(node, fallbackLaunch)),
          },
        ],
      },
    ];
  }
  if (depth === 2) {
    return [
      {
        id: crypto.randomUUID(),
        title: "Contenu",
        chapters: nodes.map((chapter) => ({
          id: crypto.randomUUID(),
          title: chapter.title || fallbackTitle,
          duration: "",
          type: "text" as const,
          subchapters: (chapter.children.length ? chapter.children : [chapter]).map((node) =>
            scormSubchapter(node, fallbackLaunch),
          ),
        })),
      },
    ];
  }
  return nodes.map((section) => ({
    id: crypto.randomUUID(),
    title: section.title || "Contenu",
    chapters: (section.children.length ? section.children : [section]).map((chapter) => ({
      id: crypto.randomUUID(),
      title: chapter.title || section.title || fallbackTitle,
      duration: "",
      type: "text" as const,
      subchapters: outlineLeaves(chapter).map((node) => scormSubchapter(node, fallbackLaunch)),
    })),
  }));
}

export function scormSnapshot(input: {
  title: string;
  format: ParsedScormPackage["format"];
  launchPath: string;
  outline?: ScormOutlineNode[];
  publisher?: "byound";
}): CourseBuilderSnapshot {
  return {
    general: {
      title: input.title,
      subtitle: "Importée depuis un package SCORM",
      description: "Contenu pédagogique d’un LMS existant, lu dans Byound.",
      category: "Formation",
      level: "Débutant",
      duration: "",
      heroImage: "",
      trailerUrl: "",
      badgeLabel: "",
      badgeDescription: "",
      publisher: input.publisher,
      scorm: { format: input.format, launchPath: input.launchPath },
    } as CourseBuilderSnapshot["general"],
    objectives: [],
    skills: [],
    sections: outlineToBuilderSections(input.outline ?? [], input.title, input.launchPath),
    resources: [],
    tests: [],
  };
}

export async function importScormCourse(input: {
  service: SupabaseClient;
  orgId: string;
  userId: string;
  fileName: string;
  bytes: Uint8Array;
  publisher?: "byound";
}): Promise<{ courseId: string; title: string; format: string }> {
  const parsed = parseScormZip(input.bytes, input.fileName);
  const snapshot = scormSnapshot({
    title: parsed.title,
    format: parsed.format,
    launchPath: parsed.launchPath,
    outline: parsed.outline,
    publisher: input.publisher,
  });
  const slugBase = slugify(parsed.title) || "scorm";
  const slug = `${slugBase}-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const { data: course, error } = await input.service
    .from("courses")
    .insert({
      title: parsed.title,
      slug,
      status: "draft",
      org_id: input.orgId,
      owner_id: input.userId,
      creator_id: input.userId,
      builder_snapshot: snapshot,
      category: "Formation",
      category_name: "Formation",
      level: "Débutant",
      description: snapshot.general.description,
      updated_at: now,
    })
    .select("id")
    .single();
  if (error || !course?.id) {
    throw new Error(error?.message || "Création de la formation impossible.");
  }
  const courseId = String(course.id);
  const prefix = `${input.orgId}/${courseId}`;
  const zipPath = `${prefix}/package.zip`;
  const zipUpload = await input.service.storage.from(SCORM_BUCKET).upload(zipPath, Buffer.from(input.bytes), {
    contentType: "application/zip",
    upsert: false,
  });
  if (zipUpload.error) {
    await input.service.from("courses").delete().eq("id", courseId);
    throw new Error(
      /bucket|not found|does not exist/i.test(zipUpload.error.message)
        ? "Stockage SCORM indisponible (migration scorm-packages à appliquer)."
        : `Fichier non enregistré : ${zipUpload.error.message}`,
    );
  }
  const meta = {
    launchPath: parsed.launchPath,
    format: parsed.format,
    fileName: input.fileName,
  };
  await input.service.storage.from(SCORM_BUCKET).upload(`${prefix}/meta.json`, Buffer.from(JSON.stringify(meta)), {
    contentType: "application/json",
    upsert: true,
  });
  for (let i = 0; i < parsed.files.length; i += 20) {
    const batch = parsed.files.slice(i, i + 20);
    const results = await Promise.all(
      batch.map((file) =>
        input.service.storage.from(SCORM_BUCKET).upload(`${prefix}/content/${file.name}`, file.data, {
          contentType: "application/octet-stream",
          upsert: false,
        }),
      ),
    );
    const failed = results.find((row) => row.error);
    if (failed?.error) {
      throw new Error(`Contenu SCORM incomplet : ${failed.error.message}`);
    }
  }
  return { courseId, title: parsed.title, format: parsed.format };
}
