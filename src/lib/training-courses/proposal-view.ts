import { parseFormationDuration } from "@/lib/training-courses/surmesure-planning";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";

export type ProposalUiStatus = "draft" | "pending" | "accepted" | "refused" | "expired";

export function resolveProposalUiStatus(course: SurMesureCourse, now = new Date()): ProposalUiStatus {
  if (course.proposal_status === "accepted") return "accepted";
  if (course.proposal_status === "refused") return "refused";
  if (course.proposal_status === "expired") return "expired";
  if (!course.proposed_at || course.proposal_status === "draft") return "draft";
  const until = course.proposal_valid_until?.trim();
  if (until) {
    const d = new Date(until);
    if (!Number.isNaN(d.getTime()) && d.getTime() < now.getTime()) return "expired";
  }
  return "pending";
}

export function proposalChipLabel(status: ProposalUiStatus): string {
  if (status === "accepted") return "Acceptée";
  if (status === "refused") return "Refusée";
  if (status === "expired") return "Expirée";
  if (status === "draft") return "Fiche formation";
  return "En attente de votre réponse";
}

export function formatPriceHt(value: number | null | undefined): string | null {
  if (value == null || !Number.isFinite(Number(value))) return null;
  return `${new Intl.NumberFormat("fr-FR").format(Number(value))} €`;
}

/** Montant pour jsPDF Helvetica (espace ASCII, jamais U+202F → « 5 / 000 € »). */
export function formatPriceHtPdf(value: number): string {
  const n = Number(value);
  const whole = Number.isInteger(n) ? String(Math.round(n)) : n.toFixed(2);
  const [intPart, dec] = whole.split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return dec ? `${grouped},${dec} €` : `${grouped} €`;
}

export function formatValidUntil(iso: string | null | undefined): string | null {
  if (!iso?.trim()) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

/** Référence commerciale dérivée de l’id (jamais un placeholder PF-XXXX). */
export function proposalReference(courseId: string, at = new Date()): string {
  const year = at.getFullYear();
  const slug = courseId.replace(/-/g, "").slice(0, 8).toUpperCase();
  return `PF-${year}-${slug || "SURMESURE"}`;
}

export function isOpcoFundable(course: SurMesureCourse): boolean {
  const text = `${course.financing_modalities ?? ""}`.trim();
  return /opco/i.test(text);
}

export function durationLabel(raw: string | null | undefined): string | null {
  const text = raw?.trim();
  return text || null;
}

export function durationDays(raw: string | null | undefined): number | null {
  if (!raw?.trim()) return null;
  return parseFormationDuration(raw).days;
}

export function halfDayHoursLabel(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;
  const parsed = parseFormationDuration(raw);
  const hours = parsed.hours / Math.max(1, parsed.halfDays);
  if (!Number.isFinite(hours) || hours <= 0) return null;
  const whole = Math.floor(hours);
  const minutes = Math.round((hours - whole) * 60);
  if (minutes === 0) return `${whole} h`;
  return `${whole} h ${String(minutes).padStart(2, "0")}`;
}

export function totalHoursLabel(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;
  const hours = parseFormationDuration(raw).hours;
  if (!Number.isFinite(hours) || hours <= 0) return null;
  const rounded = Number.isInteger(hours) ? String(hours) : String(hours).replace(".", ",");
  return `${rounded} heures au total`;
}
