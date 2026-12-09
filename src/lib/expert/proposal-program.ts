import { createId, type TrainingProgramSection } from "@/lib/training-courses/cms-types";

function countProgram(sections: TrainingProgramSection[]) {
  const chapters = sections.reduce((n, s) => n + s.chapters.length, 0);
  const subchapters = sections.reduce(
    (n, s) => n + s.chapters.reduce((m, c) => m + c.subchapters.length, 0),
    0,
  );
  return { sections: sections.length, chapters, subchapters };
}

export const EXPERT_DAY_RATE_EUR = 2000;
export const EXPERT_MIN_DAY_RATE_EUR = 1500;
export const EXPERT_MAX_DAY_RATE_EUR = 2500;
export const EXPERT_DAY_RATE_STEP_EUR = 50;
export const EXPERT_MAX_DAYS = 5;
export const EXPERT_RECOMMENDED_DAYS = 2;

export function clampProposalDays(value: unknown): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return EXPERT_RECOMMENDED_DAYS;
  return Math.min(EXPERT_MAX_DAYS, Math.max(1, n));
}

export function emptyProposalProgram(): TrainingProgramSection[] {
  return [
    {
      id: createId(),
      title: "Journée 1",
      description: "",
      chapters: [{ id: createId(), title: "Nouveau chapitre", subchapters: [{ id: createId(), title: "Nouveau sous-chapitre" }] }],
    },
  ];
}

export function parseProposalProgram(raw: unknown): TrainingProgramSection[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const section = item as Record<string, unknown>;
    const chapters = Array.isArray(section.chapters)
      ? section.chapters.flatMap((chapter) => {
          if (!chapter || typeof chapter !== "object") return [];
          const row = chapter as Record<string, unknown>;
          const subchapters = Array.isArray(row.subchapters)
            ? row.subchapters.flatMap((sub) => {
                if (!sub || typeof sub !== "object") return [];
                const subRow = sub as Record<string, unknown>;
                const title = String(subRow.title ?? "").trim();
                return [{ id: String(subRow.id ?? createId()), title: title || "Sous-chapitre" }];
              })
            : [];
          return [
            {
              id: String(row.id ?? createId()),
              title: String(row.title ?? "").trim() || "Chapitre",
              subchapters,
            },
          ];
        })
      : [];
    return [
      {
        id: String(section.id ?? createId()),
        title: String(section.title ?? "").trim() || "Section",
        description: String(section.description ?? "").trim(),
        chapters,
      },
    ];
  });
}

/** 1 journée ≈ 6 unités (sous-chapitre = 1, chapitre = 0,5, section = 0,25). Plafond 5 jours. */
export function indicativeDaysFromProgram(sections: TrainingProgramSection[]): number {
  const counts = countProgram(sections);
  const units = counts.subchapters + counts.chapters * 0.5 + counts.sections * 0.25;
  if (units <= 0) return 1;
  return Math.min(EXPERT_MAX_DAYS, Math.max(1, Math.ceil(units / 6)));
}

export function durationLabelFromDays(days: number) {
  return days <= 1 ? "1 journée" : `${days} journées`;
}

/** Libellé catalogue Byound (`1 jour` / `N jours`). */
export function catalogDurationFromDays(days: number) {
  const n = clampProposalDays(days);
  return n <= 1 ? "1 jour" : `${n} jours`;
}

export function clampProposalDayRate(value: unknown): number {
  const n = Math.round(Number(value) / EXPERT_DAY_RATE_STEP_EUR) * EXPERT_DAY_RATE_STEP_EUR;
  if (!Number.isFinite(n)) return EXPERT_DAY_RATE_EUR;
  return Math.min(EXPERT_MAX_DAY_RATE_EUR, Math.max(EXPERT_MIN_DAY_RATE_EUR, n));
}

export function priceFromDays(days: number, dayRate: number = EXPERT_DAY_RATE_EUR) {
  return clampProposalDays(days) * clampProposalDayRate(dayRate);
}

export function dayRateFromTotal(price: number | null | undefined, days: number) {
  const n = clampProposalDays(days);
  if (price == null || !Number.isFinite(Number(price)) || n <= 0) return EXPERT_DAY_RATE_EUR;
  return clampProposalDayRate(Number(price) / n);
}

export function programToContent(sections: TrainingProgramSection[]): string {
  const lines: string[] = [];
  sections.forEach((section, index) => {
    lines.push(`${index + 1}. ${section.title}`.trim());
    if (section.description) lines.push(section.description);
    section.chapters.forEach((chapter, chapterIndex) => {
      lines.push(`  ${index + 1}.${chapterIndex + 1} ${chapter.title}`.trimEnd());
      chapter.subchapters.forEach((sub) => {
        lines.push(`    — ${sub.title}`);
      });
    });
  });
  return lines.join("\n");
}

export function programIsFilled(sections: TrainingProgramSection[]) {
  return sections.some(
    (section) =>
      section.title.trim() &&
      section.chapters.some((chapter) => chapter.title.trim() && chapter.subchapters.some((sub) => sub.title.trim())),
  );
}
