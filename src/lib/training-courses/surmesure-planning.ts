import type {
  TrainingProgramChapter,
  TrainingProgramSection,
} from "@/lib/training-courses/cms-types";

export type HalfDayPart = "matin" | "apres_midi";

export type SessionSlot = {
  day: number;
  part: HalfDayPart;
  label: string;
  sectionIndexes: number[];
  sections: TrainingProgramSection[];
};

export type DurationEstimate = {
  raw: string;
  /** Jours calendaires de formation (min 1). */
  days: number;
  /** Demi-journées = Matinée/Après-midi (jours × 2). */
  halfDays: number;
  /** Heures estimées (7h/jour par défaut). */
  hours: number;
};

export type DensityTargets = {
  minSections: number;
  maxSections: number;
  minChaptersPerSection: number;
  minSubchaptersPerChapter: number;
  minChaptersTotal: number;
  minSubchaptersTotal: number;
};

/** Parse "2 jours", "14 h", "14 heures", "1,5 jour", etc. */
export function parseFormationDuration(raw: string | null | undefined): DurationEstimate {
  const text = String(raw ?? "").trim().toLowerCase().replace(",", ".");
  if (!text) {
    return { raw: "2 jours", days: 2, halfDays: 4, hours: 14 };
  }

  const hoursMatch = text.match(/(\d+(?:\.\d+)?)\s*h(?:eures?)?\b/);
  if (hoursMatch) {
    const hours = Math.max(3.5, Number(hoursMatch[1]));
    const days = Math.max(1, Math.round(hours / 7));
    return { raw: text, days, halfDays: days * 2, hours };
  }

  const daysMatch = text.match(/(\d+(?:\.\d+)?)\s*jours?\b/);
  if (daysMatch) {
    const daysFloat = Math.max(0.5, Number(daysMatch[1]));
    const days = Math.max(1, Math.ceil(daysFloat));
    return { raw: text, days, halfDays: days * 2, hours: daysFloat * 7 };
  }

  // Fallback numérique seul → jours
  const num = Number(text.replace(/[^\d.]/g, ""));
  if (Number.isFinite(num) && num > 0) {
    if (num >= 6) {
      // probablement des heures
      const hours = num;
      const days = Math.max(1, Math.round(hours / 7));
      return { raw: text, days, halfDays: days * 2, hours };
    }
    const days = Math.max(1, Math.ceil(num));
    return { raw: text, days, halfDays: days * 2, hours: days * 7 };
  }

  return { raw: text || "2 jours", days: 2, halfDays: 4, hours: 14 };
}

/**
 * Densité pédagogique attendue pour une durée donnée.
 * Ex. 14 h / 2 j → ~6–8 sections, 3+ chapitres, 3–4 sous-chapitres.
 */
export function densityTargetsForDuration(duration: DurationEstimate): DensityTargets {
  const days = duration.days;
  const minSections = Math.max(4, days * 3); // 1j=4, 2j=6, 3j=9
  const maxSections = Math.max(minSections + 2, days * 4); // 1j=6, 2j=8, 3j=12
  const minChaptersPerSection = 3;
  const minSubchaptersPerChapter = days >= 2 ? 4 : 3;
  return {
    minSections,
    maxSections,
    minChaptersPerSection,
    minSubchaptersPerChapter,
    minChaptersTotal: minSections * minChaptersPerSection,
    minSubchaptersTotal: minSections * minChaptersPerSection * minSubchaptersPerChapter,
  };
}

export function slotLabel(day: number, part: HalfDayPart): string {
  return part === "matin" ? `Matinée ${day}` : `Après-midi ${day}`;
}

type ChapterRef = {
  sectionIndex: number;
  section: TrainingProgramSection;
  chapter: TrainingProgramChapter;
};

function flattenChapters(sections: TrainingProgramSection[]): ChapterRef[] {
  const out: ChapterRef[] = [];
  sections.forEach((section, sectionIndex) => {
    const chapters = section.chapters.length
      ? section.chapters
      : [
          {
            id: `${section.id || sectionIndex}-theme`,
            title: section.title,
            subchapters: [],
          },
        ];
    for (const chapter of chapters) {
      out.push({ sectionIndex, section, chapter });
    }
  });
  return out;
}

function chunkEven<T>(items: T[], bucketCount: number): T[][] {
  const count = Math.max(1, bucketCount);
  const buckets: T[][] = Array.from({ length: count }, () => []);
  if (!items.length) return buckets;
  const base = Math.floor(items.length / count);
  let remainder = items.length % count;
  let cursor = 0;
  for (let i = 0; i < count; i += 1) {
    const size = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    buckets[i] = items.slice(cursor, cursor + size);
    cursor += size;
  }
  if (cursor < items.length) {
    buckets[count - 1]!.push(...items.slice(cursor));
  }
  return buckets;
}

function regroup(refs: ChapterRef[]): { sectionIndexes: number[]; sections: TrainingProgramSection[] } {
  const order: number[] = [];
  const byIndex = new Map<number, ChapterRef[]>();
  for (const ref of refs) {
    if (!byIndex.has(ref.sectionIndex)) {
      order.push(ref.sectionIndex);
      byIndex.set(ref.sectionIndex, []);
    }
    byIndex.get(ref.sectionIndex)!.push(ref);
  }
  return {
    sectionIndexes: order,
    sections: order.map((idx) => {
      const list = byIndex.get(idx)!;
      const base = list[0]!.section;
      return { ...base, chapters: list.map((item) => item.chapter) };
    }),
  };
}

function emptySlot(day: number, part: HalfDayPart): SessionSlot {
  return {
    day,
    part,
    label: slotLabel(day, part),
    sectionIndexes: [],
    sections: [],
  };
}

/**
 * Répartit le programme sur TOUTE la durée annoncée (Matin / Après-midi × N jours).
 * Les chapitres sont d’abord découpés par jour, puis en deux demi-journées —
 * un programme « court » (peu de sections) n’est plus compacté sur 2 jours.
 */
export function buildSessionPlan(
  sections: TrainingProgramSection[],
  durationRaw: string | null | undefined,
): SessionSlot[] {
  const duration = parseFormationDuration(durationRaw);
  const days = Math.max(1, duration.days);
  const halfDays = Math.max(2, days * 2);
  const chapters = flattenChapters(sections);

  if (!chapters.length) {
    return Array.from({ length: halfDays }, (_, i) => {
      const day = Math.floor(i / 2) + 1;
      const part: HalfDayPart = i % 2 === 0 ? "matin" : "apres_midi";
      return emptySlot(day, part);
    });
  }

  const byDay = chunkEven(chapters, days);
  const slots: SessionSlot[] = [];
  byDay.forEach((dayChapters, dayIndex) => {
    const day = dayIndex + 1;
    const [matinRefs, apresRefs] = chunkEven(dayChapters, 2);
    const matin = regroup(matinRefs);
    const apres = regroup(apresRefs);
    slots.push({
      day,
      part: "matin",
      label: slotLabel(day, "matin"),
      sectionIndexes: matin.sectionIndexes,
      sections: matin.sections,
    });
    slots.push({
      day,
      part: "apres_midi",
      label: slotLabel(day, "apres_midi"),
      sectionIndexes: apres.sectionIndexes,
      sections: apres.sections,
    });
  });

  while (slots.length < halfDays) {
    const i = slots.length;
    const day = Math.floor(i / 2) + 1;
    const part: HalfDayPart = i % 2 === 0 ? "matin" : "apres_midi";
    slots.push(emptySlot(day, part));
  }

  return slots;
}

export function describeDensityForPrompt(duration: DurationEstimate, targets: DensityTargets): string {
  const slots = Array.from({ length: duration.halfDays }, (_, i) => {
    const day = Math.floor(i / 2) + 1;
    const part: HalfDayPart = i % 2 === 0 ? "matin" : "apres_midi";
    return slotLabel(day, part);
  }).join(", ");

  return [
    `Durée estimée : ${duration.hours} h ≈ ${duration.days} jour(s) = ${duration.halfDays} demi-journées (${slots}).`,
    `Densité OBLIGATOIRE : ${targets.minSections} à ${targets.maxSections} SECTIONS,`,
    `chaque section ≥ ${targets.minChaptersPerSection} CHAPITRES,`,
    `chaque chapitre ≥ ${targets.minSubchaptersPerChapter} SOUS-CHAPITRES.`,
    `Minimum global : ${targets.minChaptersTotal} chapitres et ${targets.minSubchaptersTotal} sous-chapitres.`,
    `Pense le programme pour qu'il se découpe naturellement en ${slots} (plusieurs sections par demi-journée si besoin).`,
    `Une demi-journée ≈ 3h30 : prévoir assez de matière (mise en situation, cas, quiz, debrief).`,
  ].join(" ");
}
