import { NextResponse } from "next/server";

import { resolveSchoolIdForEcoleDashboard } from "@/lib/auth/school-access";
import { getSession } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import {
  asUploadFile,
  documentUploadSchema,
  parseInput,
  resolveCfaDocumentMime,
} from "@/lib/cfa/fiche-input";
import { loadCfaApplicationBoard, loadCfaCompanies } from "@/lib/cfa/load-cfa-crm";
import { listPrivateFiles, type CfaPrivateFile } from "@/lib/cfa-applications";
import { recordCfaTouch } from "@/lib/cfa/upsert-cfa-person";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const DOCUMENT_KINDS = new Set(["identity", "social_security", "diploma", "transcript", "attestation", "cv"]);
const MAX_DIRECT_BODY = 3.5 * 1024 * 1024;

const STAFF_CURSUS = "_staff_curriculum_id";
const STAFF_COMPANY = "_staff_host_company_id";

async function authorize() {
  if (!(await isSuperAdmin())) {
    return { error: NextResponse.json({ error: "Accès refusé" }, { status: 403 }) };
  }
  const session = await getSession();
  const supabase = await getServerClient();
  const db = getServiceRoleClient();
  if (!session?.id || !supabase || !db) {
    return { error: NextResponse.json({ error: "Service indisponible" }, { status: 503 }) };
  }
  const schoolId = await resolveSchoolIdForEcoleDashboard(session.id, session.email, supabase);
  return { db, schoolId, actorId: session.id };
}

export async function GET() {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const ctx = await authorize();
  if ("error" in ctx) return ctx.error;
  const { db, schoolId } = ctx;
  const curriculaQuery = schoolId
    ? db
        .from("school_curricula")
        .select("id, name, code")
        .eq("school_id", schoolId)
        .neq("status", "archived")
        .order("name")
    : db.from("school_curricula").select("id, name, code").neq("status", "archived").order("name");
  const [board, companies, curricula] = await Promise.all([
    loadCfaApplicationBoard(db, "admin"),
    loadCfaCompanies(db),
    curriculaQuery,
  ]);
  if ("error" in board && board.error) return NextResponse.json({ error: board.error }, { status: 400 });
  // Apprentis = admis OU déjà en contrat (sinon ils disparaissent dès le passage en "contract")
  const APPRENTICE_STATUSES = new Set(["admitted", "contract"]);
  const students = (board.applications ?? []).filter((row) =>
    APPRENTICE_STATUSES.has(String((row as { status?: string }).status ?? "")),
  );
  // Filet anti-doublons : même code/nom seedé sur plusieurs écoles (si schoolId introuvable)
  const seen = new Set<string>();
  const uniqueCurricula = (curricula.data ?? []).filter((row) => {
    const key = String(row.code ?? row.name ?? row.id).trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return NextResponse.json({
    students,
    companies: "companies" in companies ? companies.companies : [],
    curricula: uniqueCurricula,
  });
}

export async function PATCH(request: Request) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const ctx = await authorize();
  if ("error" in ctx) return ctx.error;
  const body = (await request.json().catch(() => null)) as {
    id?: string;
    curriculumId?: string | null;
    companyId?: string | null;
  } | null;
  const id = String(body?.id ?? "").trim();
  if (!id) return NextResponse.json({ error: "Dossier manquant." }, { status: 400 });

  const { data: current, error } = await ctx.db
    .from("cfa_applications")
    .select("cerfa_data")
    .eq("id", id)
    .maybeSingle();
  if (error || !current) return NextResponse.json({ error: "Dossier introuvable." }, { status: 404 });

  const cerfa = {
    ...((current.cerfa_data ?? {}) as Record<string, string>),
  };
  if (body && "curriculumId" in body) cerfa[STAFF_CURSUS] = String(body.curriculumId ?? "");
  if (body && "companyId" in body) cerfa[STAFF_COMPANY] = String(body.companyId ?? "");

  const { error: updateError } = await ctx.db.from("cfa_applications").update({ cerfa_data: cerfa }).eq("id", id);
  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 400 });
  const changes = [
    body && "curriculumId" in body ? `Cursus : ${String(body.curriculumId || "aucun")}` : "",
    body && "companyId" in body ? `Entreprise : ${String(body.companyId || "aucune")}` : "",
  ].filter(Boolean);
  await recordCfaTouch(ctx.db, {
    personId: id,
    type: body && "companyId" in body ? "placement" : "curriculum",
    detail: changes.join(" · "),
    createdBy: ctx.actorId,
  });
  return NextResponse.json({ ok: true });
}

type StaffDb = NonNullable<ReturnType<typeof getServiceRoleClient>>;

function documentKey(kind: string) {
  return DOCUMENT_KINDS.has(kind) ? kind : `scan_${Date.now()}`;
}

async function persistStaffDocument(
  db: StaffDb,
  params: {
    id: string;
    actorId: string;
    kind: string;
    label: string;
    path: string;
    mime: string;
    size: number;
    originalName: string;
  },
) {
  const { data: application } = await db
    .from("cfa_applications")
    .select("id, administrative_documents, private_files")
    .eq("id", params.id)
    .maybeSingle();
  if (!application) return { error: "Dossier introuvable." as const };

  const key = documentKey(params.kind);
  const documents = {
    ...((application.administrative_documents ?? {}) as Record<string, string>),
    [key]: params.path,
  };
  const currentFiles = (application.private_files ?? {}) as Record<string, CfaPrivateFile | CfaPrivateFile[]>;
  const nextFile: CfaPrivateFile = {
    path: params.path,
    original_name: (params.originalName || params.label).slice(0, 240),
    mime_type: params.mime,
    size_bytes: params.size,
    uploaded_at: new Date().toISOString(),
  };
  const privateFiles = {
    ...currentFiles,
    [key]: [...listPrivateFiles(currentFiles, key), nextFile],
  };
  const patch: Record<string, unknown> = {
    administrative_documents: documents,
    private_files: privateFiles,
  };
  if (key === "cv") patch.cv_path = params.path;
  const { error: updateError } = await db.from("cfa_applications").update(patch).eq("id", params.id);
  if (updateError) return { error: updateError.message };
  await recordCfaTouch(db, {
    personId: params.id,
    type: "document",
    detail: `Dépôt : ${params.label}`,
    createdBy: params.actorId,
    proofUrl: params.path,
  });
  return { ok: true as const };
}

export async function POST(request: Request) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const ctx = await authorize();
  if ("error" in ctx) return ctx.error;

  const headerType = request.headers.get("content-type") ?? "";
  if (headerType.includes("application/json")) {
    const body = (await request.json().catch(() => null)) as {
      action?: string;
      id?: string;
      kind?: string;
      label?: string;
      fileName?: string;
      fileSize?: number;
      fileType?: string;
      path?: string;
    } | null;
    const action = String(body?.action ?? "");
    const parsed = parseInput(
      documentUploadSchema,
      {
        id: String(body?.id ?? ""),
        label: String(body?.label ?? "").trim() || "Document",
        kind: String(body?.kind ?? ""),
        fileName: String(body?.fileName ?? ""),
        fileSize: Number(body?.fileSize ?? 0),
        fileType: resolveCfaDocumentMime(String(body?.fileName ?? ""), String(body?.fileType ?? "")),
      },
      "Fichier ou dossier manquant.",
    );
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const { data: application } = await ctx.db
      .from("cfa_applications")
      .select("id")
      .eq("id", parsed.data.id)
      .maybeSingle();
    if (!application) return NextResponse.json({ error: "Dossier introuvable." }, { status: 404 });

    const kind = parsed.data.kind ?? "";
    const key = documentKey(kind);
    const extension = parsed.data.fileName.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "");
    const suffix = extension ? `.${extension}` : parsed.data.fileType === "application/pdf" ? ".pdf" : "";

    if (action === "prepare") {
      await ctx.db.storage.updateBucket("cfa-applications", {
        fileSizeLimit: 50 * 1024 * 1024,
        allowedMimeTypes: [
          "application/pdf",
          "image/jpeg",
          "image/png",
          "image/webp",
          "image/heic",
          "image/heif",
          "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "video/mp4",
          "video/webm",
          "audio/mpeg",
          "audio/mp4",
          "audio/webm",
        ],
      });
      const path = `${application.id}/${key}-${crypto.randomUUID()}${suffix}`;
      const signed = await ctx.db.storage.from("cfa-applications").createSignedUploadUrl(path);
      if (signed.error || !signed.data?.signedUrl) {
        return NextResponse.json(
          { error: signed.error?.message || "Préparation de l’upload impossible." },
          { status: 400 },
        );
      }
      return NextResponse.json({
        ok: true,
        path: signed.data.path ?? path,
        token: signed.data.token,
        signedUrl: signed.data.signedUrl,
        mime: parsed.data.fileType,
        key,
      });
    }

    if (action === "complete") {
      const path = String(body?.path ?? "").trim();
      if (!path.startsWith(`${application.id}/`)) {
        return NextResponse.json({ error: "Chemin de fichier invalide." }, { status: 400 });
      }
      const saved = await persistStaffDocument(ctx.db, {
        id: parsed.data.id,
        actorId: ctx.actorId,
        kind,
        label: parsed.data.label,
        path,
        mime: parsed.data.fileType,
        size: parsed.data.fileSize,
        originalName: parsed.data.fileName,
      });
      if ("error" in saved && saved.error) {
        return NextResponse.json({ error: saved.error }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Action inconnue." }, { status: 400 });
  }

  const formData = await request.formData().catch(() => null);
  const file = asUploadFile(formData?.get("file") ?? null);
  const inferredType = file ? resolveCfaDocumentMime(file.name, file.type) : "";
  const parsed = parseInput(
    documentUploadSchema,
    {
      id: String(formData?.get("id") ?? ""),
      label: String(formData?.get("label") ?? "").trim() || "Document",
      kind: String(formData?.get("kind") ?? ""),
      fileName: file?.name ?? "",
      fileSize: file?.size ?? 0,
      fileType: inferredType,
    },
    "Fichier ou dossier manquant.",
  );
  if (!parsed.ok || !file) {
    return NextResponse.json(
      { error: parsed.ok ? "Fichier ou dossier manquant." : parsed.error },
      { status: 400 },
    );
  }
  if (file.size > MAX_DIRECT_BODY) {
    return NextResponse.json(
      {
        error: "PDF trop lourd pour l’envoi classique. Rechargez la page puis réessayez.",
        code: "USE_SIGNED_UPLOAD",
      },
      { status: 413 },
    );
  }

  const { data: application } = await ctx.db
    .from("cfa_applications")
    .select("id")
    .eq("id", parsed.data.id)
    .maybeSingle();
  if (!application) return NextResponse.json({ error: "Dossier introuvable." }, { status: 404 });

  const kind = parsed.data.kind ?? "";
  const key = documentKey(kind);
  const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${application.id}/${key}-${crypto.randomUUID()}${extension ? `.${extension}` : parsed.data.fileType === "application/pdf" ? ".pdf" : ""}`;
  const { error: uploadError } = await ctx.db.storage.from("cfa-applications").upload(path, await file.arrayBuffer(), {
    contentType: parsed.data.fileType,
    upsert: false,
  });
  if (uploadError) return NextResponse.json({ error: uploadError.message }, { status: 400 });

  const saved = await persistStaffDocument(ctx.db, {
    id: parsed.data.id,
    actorId: ctx.actorId,
    kind,
    label: parsed.data.label,
    path,
    mime: parsed.data.fileType,
    size: file.size,
    originalName: file.name,
  });
  if ("error" in saved && saved.error) {
    return NextResponse.json({ error: saved.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
