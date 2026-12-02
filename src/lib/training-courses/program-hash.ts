import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";

function normalize(sections: TrainingProgramSection[] | null | undefined) {
  return (sections ?? []).map((section) => ({
    title: String(section.title ?? "").trim(),
    description: String(section.description ?? "").trim(),
    chapters: (section.chapters ?? []).map((chapter) => ({
      title: String(chapter.title ?? "").trim(),
      subchapters: (chapter.subchapters ?? []).map((sub) => String(sub.title ?? "").trim()),
    })),
  }));
}

export function hashProgramStructure(sections: TrainingProgramSection[] | null | undefined): string {
  const json = JSON.stringify(normalize(sections));
  let hash = 5381;
  for (let i = 0; i < json.length; i += 1) {
    hash = (hash * 33) ^ json.charCodeAt(i);
  }
  return (hash >>> 0).toString(16);
}

export function programChangedSinceSend(
  current: TrainingProgramSection[] | null | undefined,
  sentHash: string | null | undefined,
): boolean {
  if (!sentHash?.trim()) return false;
  return hashProgramStructure(current) !== sentHash.trim();
}
