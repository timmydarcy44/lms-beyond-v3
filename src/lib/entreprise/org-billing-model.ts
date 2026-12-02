import { formatEuro } from "@/lib/money/format-euro";

export const QUOTE_STATUSES = ["a_signer", "signe", "refuse", "expire"] as const;
export const PAYMENT_STATUSES = ["a_regler", "payee", "en_retard"] as const;

export type QuoteStatus = (typeof QUOTE_STATUSES)[number];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type TrainingUrgency = "a_signer" | "a_regler" | "en_cours" | "terminee";
export type DocTileState = "issued" | "action" | "upcoming";
export type OrgDocKind = "devis" | "convention" | "invoice";

export type OrgBillingDoc = {
  id: string;
  kind: OrgDocKind;
  dossierId: string | null;
  trainingCourseId: string | null;
  title: string;
  number: string | null;
  issuedAt: string | null;
  amountHtCents: number | null;
  amountTvaCents: number | null;
  amountTtcCents: number | null;
  quoteStatus: QuoteStatus | null;
  paymentStatus: PaymentStatus | null;
  dueDate: string | null;
  href: string;
  signHref: string | null;
};

export function isQuoteStatus(value: string | null | undefined): value is QuoteStatus {
  return Boolean(value && (QUOTE_STATUSES as readonly string[]).includes(value));
}

export function isPaymentStatus(value: string | null | undefined): value is PaymentStatus {
  return Boolean(value && (PAYMENT_STATUSES as readonly string[]).includes(value));
}

export function centsOrNull(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n <= 0) return null;
  return n;
}

export function formatHt(cents: number | null | undefined): string {
  if (cents == null) return "—";
  return `${formatEuro(cents)} HT`;
}

export function deriveQuoteStatus(input: {
  quoteStatus?: string | null;
  signedAt?: string | null;
  sentAt?: string | null;
  status?: string | null;
}): QuoteStatus | null {
  if (isQuoteStatus(input.quoteStatus)) return input.quoteStatus;
  if (input.signedAt || input.status === "signed") return "signe";
  if (input.sentAt) return "a_signer";
  return null;
}

export function derivePaymentStatus(
  input: {
    paymentStatus?: string | null;
    paidAt?: string | null;
    status?: string | null;
    dueAt?: string | null;
    dueDate?: string | null;
  },
  now = new Date(),
): PaymentStatus | null {
  if (isPaymentStatus(input.paymentStatus)) return input.paymentStatus;
  if (input.paidAt || input.status === "paid") return "payee";
  if (input.status === "overdue") return "en_retard";
  const dueRaw = (input.dueDate || input.dueAt || "").slice(0, 10);
  const today = now.toISOString().slice(0, 10);
  if (input.status === "issued" && !input.paidAt && dueRaw && dueRaw < today) return "en_retard";
  if (input.status === "issued" && !input.paidAt) return "a_regler";
  return null;
}

export function remainingToPayCents(invoices: Array<{ paymentStatus: PaymentStatus | null; amountHtCents: number | null }>) {
  const known = invoices.filter((row) => row.paymentStatus != null);
  if (known.length === 0) return null;
  let sum = 0;
  let any = false;
  for (const row of known) {
    if (row.paymentStatus === "a_regler" || row.paymentStatus === "en_retard") {
      if (row.amountHtCents == null) continue;
      sum += row.amountHtCents;
      any = true;
    }
  }
  return any ? sum : 0;
}

export function sumKnownHt(rows: Array<{ amountHtCents: number | null }>): number | null {
  const values = rows.map((row) => row.amountHtCents).filter((n): n is number => n != null);
  if (!values.length) return null;
  return values.reduce((a, b) => a + b, 0);
}

export function latestByIssued<T extends { issuedAt: string | null }>(rows: T[]): T | null {
  if (!rows.length) return null;
  return [...rows].sort((a, b) => (b.issuedAt || "").localeCompare(a.issuedAt || ""))[0] ?? null;
}

export function groupKeyFor(doc: {
  trainingCourseId: string | null;
  dossierId: string | null;
  id: string;
  kind: OrgDocKind;
}) {
  if (doc.trainingCourseId) return `course:${doc.trainingCourseId}`;
  if (doc.dossierId) return `dossier:${doc.dossierId}`;
  return `loose:${doc.kind}:${doc.id}`;
}

export function urgencyForGroup(input: {
  devis: OrgBillingDoc | null;
  convention: OrgBillingDoc | null;
  invoice: OrgBillingDoc | null;
}): TrainingUrgency {
  if (input.devis?.quoteStatus === "a_signer") return "a_signer";
  if (input.invoice?.paymentStatus === "a_regler" || input.invoice?.paymentStatus === "en_retard") {
    return "a_regler";
  }
  if (input.invoice?.paymentStatus === "payee") return "terminee";
  return "en_cours";
}

export function globalChip(urgency: TrainingUrgency): { label: string; tone: "green" | "amber" | "neutral" } {
  if (urgency === "a_signer") return { label: "Devis à signer", tone: "amber" };
  if (urgency === "a_regler") return { label: "Facture à régler", tone: "amber" };
  if (urgency === "terminee") return { label: "Facturée", tone: "green" };
  return { label: "En cours", tone: "neutral" };
}

export function tileState(kind: OrgDocKind, doc: OrgBillingDoc | null): DocTileState {
  if (!doc) return "upcoming";
  if (kind === "devis" && doc.quoteStatus === "a_signer") return "action";
  if (kind === "invoice" && (doc.paymentStatus === "a_regler" || doc.paymentStatus === "en_retard")) return "action";
  return "issued";
}

export const AVATAR_COLORS = ["#6E5BFF", "#2F7BF6", "#0FA594", "#E0703A", "#D6458B", "#D99A00"] as const;

export function avatarColor(title: string) {
  let hash = 0;
  for (const ch of title) hash = (hash + ch.charCodeAt(0)) % AVATAR_COLORS.length;
  return AVATAR_COLORS[hash] ?? AVATAR_COLORS[0];
}

export function monthLabel(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Sans date";
  const label = d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function shortDocDate(iso: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export function csvEscape(value: string) {
  if (/[",\n;]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}
