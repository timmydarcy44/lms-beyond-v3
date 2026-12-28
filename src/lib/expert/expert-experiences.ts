export type ExpertExperience = {
  role: string;
  company: string;
  logoUrl: string;
  start: string;
  end: string;
  current: boolean;
  missions: string;
};

const TYPE = "edge_experience";
const TRAINING_TYPE = "edge_training";

export type ExpertTraining = {
  year: string;
  title: string;
  organization: string;
  logoUrl: string;
};

export function emptyTraining(): ExpertTraining {
  return { year: "", title: "", organization: "", logoUrl: "" };
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function emptyExperience(): ExpertExperience {
  return { role: "", company: "", logoUrl: "", start: "", end: "", current: false, missions: "" };
}

export function isExperienceEntry(value: unknown) {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  const type = String(row._type ?? "");
  if (type === "edge_registration_meta" || type === "edge_review_note" || type === "cfa_contributor" || type === TRAINING_TYPE) return false;
  if (type === TYPE) return true;
  return Boolean(text(row.company) || text(row.project) || text(row.missions));
}

export function parseExpertExperiences(references: unknown): ExpertExperience[] {
  if (!Array.isArray(references)) return [];
  return references.flatMap((item) => {
    if (!isExperienceEntry(item) || !item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const company = text(row.company);
    const role = text(row.role) || text(row.title);
    const missions = text(row.missions) || text(row.project);
    if (!company && !role && !missions) return [];
    return [
      {
        role,
        company,
        logoUrl: text(row.logoUrl) || text(row.logo_url),
        start: text(row.start) || text(row.started_at),
        end: text(row.end) || text(row.ended_at),
        current: row.current === true,
        missions,
      },
    ];
  });
}

export function serializeExpertExperiences(rows: ExpertExperience[]) {
  return rows
    .map((row) => ({
      _type: TYPE,
      role: row.role.trim(),
      company: row.company.trim(),
      logoUrl: row.logoUrl.trim(),
      start: row.start.trim(),
      end: row.current ? "" : row.end.trim(),
      current: row.current,
      missions: row.missions.trim(),
    }))
    .filter((row) => row.company || row.role || row.missions);
}

export function formatExperienceDates(row: Pick<ExpertExperience, "start" | "end" | "current">) {
  const start = formatMonth(row.start);
  if (row.current) return start ? `Depuis ${start}` : "En cours";
  const end = formatMonth(row.end);
  if (start && end) return `${start} — ${end}`;
  return start || end || "";
}

function formatMonth(value: string) {
  const match = value.trim().match(/^(\d{4})-(\d{2})/);
  if (!match) return value.trim();
  const date = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  if (Number.isNaN(date.getTime())) return value.trim();
  return date.toLocaleDateString("fr-FR", { month: "short", year: "numeric" });
}

export function keepNonExperienceReferences(references: unknown) {
  if (!Array.isArray(references)) return [];
  return references.filter((item) => !isExperienceEntry(item) && !isTrainingEntry(item));
}

export function isTrainingEntry(value: unknown) {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return String(row._type ?? "") === TRAINING_TYPE;
}

export function parseExpertTrainings(references: unknown): ExpertTraining[] {
  if (!Array.isArray(references)) return [];
  return references.flatMap((item) => {
    if (!isTrainingEntry(item) || !item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const title = text(row.title) || text(row.name);
    const year = text(row.year);
    const organization = text(row.organization) || text(row.school);
    if (!title) return [];
    return [{ year, title, organization, logoUrl: text(row.logoUrl) || text(row.logo_url) }];
  });
}

export function serializeExpertTrainings(rows: ExpertTraining[]) {
  return rows
    .map((row) => ({
      _type: TRAINING_TYPE,
      year: row.year.trim(),
      title: row.title.trim(),
      organization: row.organization.trim(),
      logoUrl: row.logoUrl.trim(),
    }))
    .filter((row) => row.title);
}
