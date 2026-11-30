/** Entretien de parcours professionnel — C. trav. art. L6315-1, loi n° 2025-989 du 24 octobre 2025. */

export type CareerDeadlineStatus = "done" | "to_plan" | "upcoming" | "late";

export type CareerDeadlineItem = {
  key: "last_professional" | "next_parcours" | "state_of_play" | "midcareer";
  title: string;
  date: string;
  status: CareerDeadlineStatus;
};

export type CareerDeadlineInput = {
  hireDate: string | null | undefined;
  /** Dernier entretien professionnel ou de parcours réalisé (y compris importé / ancien régime). */
  lastProfessionalDate?: string | null;
  /** Périodicité d’accord collectif, entre 1 et 4 ans. Défaut 4. */
  periodYears?: number | null;
  midcareerVisitDate?: string | null;
  today?: string;
};

export type CareerDeadlineResult = {
  computable: boolean;
  periodYears: number;
  items: CareerDeadlineItem[];
};

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})/;

export function parseISODateOnly(value: string | null | undefined): Date | null {
  if (!value) return null;
  const match = ISO_DAY.exec(value.trim());
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

export function toISODateOnly(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addYearsIso(iso: string, years: number): string | null {
  const date = parseISODateOnly(iso);
  if (!date) return null;
  date.setFullYear(date.getFullYear() + years);
  return toISODateOnly(date);
}

export function addMonthsIso(iso: string, months: number): string | null {
  const date = parseISODateOnly(iso);
  if (!date) return null;
  date.setMonth(date.getMonth() + months);
  return toISODateOnly(date);
}

export function clampInterviewPeriodYears(value: number | null | undefined): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 4;
  return Math.min(4, Math.max(1, Math.round(n)));
}

export function isCareerInterviewDocument(input: { document_type?: string | null; title?: string | null }) {
  const type = String(input.document_type ?? "").toLowerCase();
  if (
    type === "entretien_parcours" ||
    type === "entretien_professionnel" ||
    type === "entretien_importe"
  ) {
    return true;
  }
  const title = String(input.title ?? "");
  return /entretien\s+(professionnel|de parcours)/i.test(title);
}

function futureStatus(due: string, today: string): CareerDeadlineStatus {
  if (due < today) return "late";
  const dueDate = parseISODateOnly(due);
  const now = parseISODateOnly(today);
  if (!dueDate || !now) return "upcoming";
  const days = (dueDate.getTime() - now.getTime()) / 86_400_000;
  if (days <= 90) return "to_plan";
  return "upcoming";
}

export function computeCareerInterviewDeadlines(input: CareerDeadlineInput): CareerDeadlineResult {
  const periodYears = clampInterviewPeriodYears(input.periodYears);
  const hire = parseISODateOnly(input.hireDate ?? null);
  if (!hire) {
    return { computable: false, periodYears, items: [] };
  }
  const hireIso = toISODateOnly(hire);
  const todayIso = input.today ?? toISODateOnly(new Date());
  const last = parseISODateOnly(input.lastProfessionalDate ?? null);
  const lastIso = last ? toISODateOnly(last) : null;

  const items: CareerDeadlineItem[] = [];

  if (lastIso) {
    items.push({
      key: "last_professional",
      title: "Entretien professionnel",
      date: lastIso,
      status: "done",
    });
  }

  const firstDue = addYearsIso(hireIso, 1);
  const nextDue = lastIso ? addYearsIso(lastIso, periodYears) : firstDue;
  if (nextDue) {
    items.push({
      key: "next_parcours",
      title: "Entretien de parcours professionnel",
      date: nextDue,
      status: futureStatus(nextDue, todayIso),
    });
  }

  const stateDue = addYearsIso(hireIso, 8);
  if (stateDue) {
    items.push({
      key: "state_of_play",
      title: "État des lieux récapitulatif",
      date: stateDue,
      status: futureStatus(stateDue, todayIso),
    });
  }

  const visit = parseISODateOnly(input.midcareerVisitDate ?? null);
  if (visit) {
    const midDue = addMonthsIso(toISODateOnly(visit), 2);
    if (midDue) {
      items.push({
        key: "midcareer",
        title: "Entretien de mi-carrière",
        date: midDue,
        status: futureStatus(midDue, todayIso),
      });
    }
  }

  return { computable: true, periodYears, items };
}

export function careerDeadlineStatusLabel(status: CareerDeadlineStatus) {
  if (status === "done") return "Fait";
  if (status === "to_plan") return "À planifier";
  if (status === "late") return "En retard";
  return "À venir";
}
