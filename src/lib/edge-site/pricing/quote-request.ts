import { buildQuote } from "@/lib/edge-site/pricing/quote";
import type { Commitment, Quote, QuoteInput, RecruitmentPlan } from "@/lib/edge-site/pricing/types";

export const SAAS_QUOTE_NOTIFY = ["jerome.picot@byound.fr", "timmy.darcy@byound.fr"] as const;
export const SAAS_QUOTE_SOURCE = "tarifs";
export const SAAS_QUOTE_NOTE_MARKER = "SAAS_QUOTE_JSON:";

export type SaasQuoteContact = {
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
};

export type SaasQuoteSnapshot = {
  input: QuoteInput;
  quote: Pick<Quote, "monthlyCents" | "yearlyCents" | "needsQuote" | "lines">;
};

const COMMITMENTS = new Set<Commitment>(["annual", "prepaid", "flexible"]);
const PLANS = new Set<RecruitmentPlan>(["essential", "pro", "enterprise"]);

function clampCount(value: unknown): number {
  const n = typeof value === "number" ? value : Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(10_000, Math.floor(n));
}

export function parseQuoteInputFromUnknown(raw: unknown): QuoteInput | null {
  if (!raw || typeof raw !== "object") return null;
  const body = raw as Record<string, unknown>;
  const commitment = String(body.commitment ?? "annual") as Commitment;
  if (!COMMITMENTS.has(commitment)) return null;
  const plan = String(
    (body.recruitment as { plan?: string } | undefined)?.plan ?? body.recruitment_plan ?? "pro",
  ) as RecruitmentPlan;
  if (!PLANS.has(plan)) return null;
  const learning = body.learning as { enabled?: boolean; learners?: unknown } | undefined;
  return {
    employees: clampCount(body.employees),
    rh: body.rh === true || body.rh === "1" || body.rh === 1,
    learning: {
      enabled: learning?.enabled === true || body.learning === true || body.learning === "1",
      learners: clampCount(learning?.learners ?? body.learners ?? body.employees),
    },
    recruitment: {
      enabled:
        (typeof body.recruitment === "object" && body.recruitment
          ? Boolean((body.recruitment as { enabled?: boolean }).enabled)
          : body.recruitment === true || body.recruitment === "1") || false,
      plan,
    },
    commitment,
  };
}

export function snapshotFromInput(input: QuoteInput): SaasQuoteSnapshot {
  const quote = buildQuote(input);
  return {
    input,
    quote: {
      monthlyCents: quote.monthlyCents,
      yearlyCents: quote.yearlyCents,
      needsQuote: quote.needsQuote,
      lines: quote.lines,
    },
  };
}

export function encodeQuoteNotes(snapshot: SaasQuoteSnapshot, contact: SaasQuoteContact): string {
  const lines = snapshot.quote.lines
    .map((line) => {
      const amount = line.monthlyCents == null ? "sur devis" : `${(line.monthlyCents / 100).toFixed(2)} € HT / mois`;
      return `- ${line.label}${line.detail ? ` (${line.detail})` : ""} : ${amount}`;
    })
    .join("\n");
  const human = [
    `Demande de devis SaaS — ${contact.companyName}`,
    `Contact : ${contact.contactName} · ${contact.email} · ${contact.phone}`,
    `Collaborateurs : ${snapshot.input.employees}`,
    `Formule : ${commitmentLabel(snapshot.input.commitment)}`,
    lines,
    `Total : ${(snapshot.quote.monthlyCents / 100).toFixed(2)} € HT / mois · ${(snapshot.quote.yearlyCents / 100).toFixed(2)} € HT / an`,
  ].join("\n");
  return `${human}\n\n${SAAS_QUOTE_NOTE_MARKER}${JSON.stringify(snapshot)}`;
}

export function parseQuoteSnapshotFromNotes(notes: string | null | undefined): SaasQuoteSnapshot | null {
  const text = String(notes ?? "");
  const index = text.lastIndexOf(SAAS_QUOTE_NOTE_MARKER);
  if (index < 0) return null;
  try {
    const parsed = JSON.parse(text.slice(index + SAAS_QUOTE_NOTE_MARKER.length)) as SaasQuoteSnapshot;
    const input = parseQuoteInputFromUnknown(parsed?.input);
    if (!input) return null;
    return snapshotFromInput(input);
  } catch {
    return null;
  }
}

export function commitmentLabel(commitment: Commitment): string {
  if (commitment === "prepaid") return "Paiement annuel (−20 %)";
  if (commitment === "flexible") return "Sans engagement (+20 %)";
  return "Engagement annuel (paiement mensuel)";
}

export function quotedProductsFromSnapshot(snapshot: SaasQuoteSnapshot) {
  return snapshot.quote.lines
    .map((line) => {
      if (line.monthlyCents == null) return null;
      if (line.module === "rh") return { id: "licence_rh" as const, qty: 1, unit_cents: line.monthlyCents };
      if (line.module === "learning") return { id: "licence_lms" as const, qty: 1, unit_cents: line.monthlyCents };
      return { id: "edge_recruit" as const, qty: 1, unit_cents: line.monthlyCents };
    })
    .filter((line): line is { id: "licence_rh" | "licence_lms" | "edge_recruit"; qty: number; unit_cents: number } =>
      Boolean(line),
    );
}
