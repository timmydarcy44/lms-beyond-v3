import type { TrainingCoursePublic } from "@/lib/training-courses/types";
import { TRAINING_FORMATION_BASE_PATH } from "@/lib/training-courses/types";
import { buildPublicRecognition } from "@/lib/training-courses/public-recognition";

export type ParticulierFormat = "court" | "intensif";

export function isPersistedCatalogRow(course: TrainingCoursePublic): boolean {
  return Boolean(course.created_at);
}

export function inferParticulierFormat(course: TrainingCoursePublic): ParticulierFormat {
  const duration = String(course.duration ?? "").toLowerCase();
  const formats = (course.formats ?? []).join(" ").toLowerCase();
  const modality = String(course.pedagogical_modality ?? "").toLowerCase();
  const hay = `${duration} ${formats} ${modality}`;

  if (/elearning|e-learning|asynchrone/.test(hay)) return "court";
  if (/\b\d+(?:[.,]\d+)?\s*h\b|heure/.test(duration) && !/jour|semaine/.test(duration)) return "court";
  if (/jour|semaine|intensif|bootcamp|synchrone|présentiel|presentiel/.test(hay)) return "intensif";
  return "court";
}

export function formatDurationLabel(course: TrainingCoursePublic): string | null {
  const raw = String(course.duration ?? "").trim();
  return raw || null;
}

export function formatHeroBadge(course: TrainingCoursePublic): string {
  const format = inferParticulierFormat(course);
  const duration = formatDurationLabel(course);
  if (format === "court") {
    return duration ? `${duration} · en ligne` : "En ligne";
  }
  return duration ? `Intensif · ${duration}` : "Intensif";
}

export function formatFootnote(course: TrainingCoursePublic): string | null {
  const format = inferParticulierFormat(course);
  const duration = formatDurationLabel(course);
  if (!duration) return null;
  if (format === "court") return `${duration} · en ligne`;
  return `${duration} · petit groupe`;
}

export function hasOpenBadge(course: TrainingCoursePublic): boolean {
  return buildPublicRecognition(course).hasOpenBadge;
}

export function isCpfEligible(course: TrainingCoursePublic): boolean {
  if (course.cpf_eligible !== true) return false;
  const code = `${course.cpf_code ?? ""} ${course.recognition_detail ?? ""}`.trim();
  return /RNCP\s*\d+|RS\s*\d+/i.test(code);
}

export function catalogPriceEuros(course: TrainingCoursePublic): number | null {
  if (!isPersistedCatalogRow(course)) return null;
  if (course.price_on_quote) return null;
  if (course.inter_price == null || !Number.isFinite(course.inter_price) || course.inter_price <= 0) {
    return null;
  }
  return course.inter_price;
}

export function formatPriceLabel(course: TrainingCoursePublic): string | null {
  const euros = catalogPriceEuros(course);
  if (euros == null) return null;
  return `${euros.toLocaleString("fr-FR")} €`;
}

export function minPriceLabel(courses: TrainingCoursePublic[]): string | null {
  const prices = courses.map(catalogPriceEuros).filter((n): n is number => n != null);
  if (!prices.length) return null;
  const min = Math.min(...prices);
  return `À partir de ${min.toLocaleString("fr-FR")} €`;
}

export function nextSessionDate(course: TrainingCoursePublic): string | null {
  if (!isPersistedCatalogRow(course)) return null;
  const dates = (course.sessions ?? [])
    .map((session) => String(session.date ?? "").trim())
    .filter(Boolean)
    .sort();
  return dates[0] ?? null;
}

export function courseDetailHref(course: TrainingCoursePublic): string {
  return `${TRAINING_FORMATION_BASE_PATH}/${course.slug || course.id}`;
}

export function catalogThemes(courses: TrainingCoursePublic[]): string[] {
  const set = new Set<string>();
  for (const course of courses) {
    const theme = String(course.domain ?? course.thematique ?? "").trim();
    if (theme) set.add(theme);
  }
  return [...set].sort((a, b) => a.localeCompare(b, "fr"));
}

export function filterParticulierCatalog(
  courses: TrainingCoursePublic[],
  params: { q?: string; format?: string; theme?: string; financement?: string },
): TrainingCoursePublic[] {
  const q = String(params.q ?? "").trim().toLowerCase();
  const format = String(params.format ?? "").trim().toLowerCase();
  const theme = String(params.theme ?? "").trim().toLowerCase();
  const financement = String(params.financement ?? "").trim().toLowerCase();

  return courses.filter((course) => {
    if (q) {
      const hay = [course.title, course.domain, course.short_description, ...(course.objectives ?? [])]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (format === "court" || format === "intensif") {
      if (inferParticulierFormat(course) !== format) return false;
    }
    if (theme) {
      const domain = String(course.domain ?? course.thematique ?? "").toLowerCase();
      if (!domain.includes(theme)) return false;
    }
    if (financement === "cpf" && !isCpfEligible(course)) return false;
    return true;
  });
}

export function sortIntensifBySession(courses: TrainingCoursePublic[]): TrainingCoursePublic[] {
  return [...courses].sort((a, b) => {
    const da = nextSessionDate(a);
    const db = nextSessionDate(b);
    if (da && db) return da.localeCompare(db);
    if (da) return -1;
    if (db) return 1;
    return a.title.localeCompare(b.title, "fr");
  });
}

export function buildCatalogHref(
  catalogPath: string,
  params: { q?: string; format?: string; theme?: string; financement?: string },
): string {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set("q", params.q.trim());
  if (params.format) search.set("format", params.format);
  if (params.theme) search.set("theme", params.theme);
  if (params.financement) search.set("financement", params.financement);
  const qs = search.toString();
  return qs ? `${catalogPath}?${qs}` : catalogPath;
}
