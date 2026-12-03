/**
 * Assignation BtoC : offerte (mentionnée) ou vendue (défaut si assignée et non offerte).
 */

export type BtocAssignReason = "offerte" | "geste_commercial" | "vendue" | "payee_hors_site";
export type BtocCommercialKind = "achat" | "offerte" | "vendue";

const OFFERED_TOKENS = /\bofferte\b|geste_commercial|geste commercial/i;
const SOLD_TOKENS = /\bvendue\b|payee_hors_site|pay[ée]e?\s+hors\s+site/i;

export function normalizeFormationTitle(title: string): string {
  return String(title ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/^(les?|la|l['’])\s+/i, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function titlesLookSame(a: string, b: string): boolean {
  const na = normalizeFormationTitle(a);
  const nb = normalizeFormationTitle(b);
  if (!na || !nb) return false;
  return na === nb || na.includes(nb) || nb.includes(na);
}

export function parseBtocAssignReason(raw: string | null | undefined): BtocAssignReason {
  const v = String(raw ?? "").trim().toLowerCase();
  if (v === "offerte") return "offerte";
  if (v === "geste_commercial" || v === "geste commercial") return "geste_commercial";
  if (v === "vendue" || v === "payee_hors_site" || v === "payee hors site") return "vendue";
  return "vendue";
}

export function assignNotesReason(reason: BtocAssignReason): "offerte" | "geste_commercial" | "payee_hors_site" {
  if (reason === "offerte") return "offerte";
  if (reason === "geste_commercial") return "geste_commercial";
  return "payee_hors_site";
}

export function btocCommercialKind(input: {
  origin: "achat" | "assignee";
  grantReason?: string | null;
  dossierNotes?: string | null;
  assignReason?: string | null;
}): BtocCommercialKind {
  if (input.origin === "achat") return "achat";
  const blob = [input.grantReason, input.dossierNotes, input.assignReason].filter(Boolean).join(" ");
  if (OFFERED_TOKENS.test(blob)) return "offerte";
  if (SOLD_TOKENS.test(blob)) return "vendue";
  return "vendue";
}

export function btocCommercialLabel(kind: BtocCommercialKind): string {
  if (kind === "achat") return "Achat en ligne";
  if (kind === "offerte") return "Offerte";
  return "Vendue";
}

export function btocInvoiceCommercialMention(kind: BtocCommercialKind): string | null {
  if (kind === "offerte") {
    return "Formation offerte — hors vente. Cette mention figure sur le dossier d’assignation.";
  }
  return "Formation vendue (assignation hors offre commerciale).";
}
