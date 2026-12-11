import type { SupabaseClient } from "@supabase/supabase-js";
import { isBuyerKind, quoteIssueGate, type BuyerKind } from "@/lib/billing/installments";

export { quoteIssueGate };

export type QuoteToInvoice = {
  dossierId: string;
  orgId: string;
  trainingCourseId: string | null;
  courseTitle: string;
  quoteNumber: string | null;
  devisSentAt: string | null;
  devisSignedAt?: string | null;
  conventionSentAt: string | null;
  conventionSignedAt?: string | null;
  contactEmail: string | null;
  contactName: string | null;
  amountHtCents: number;
  amountTvaCents: number;
  amountTtcCents: number;
  billedHtCents: number;
  invoiceId: string | null;
  invoiceNumber: string | null;
  hasDevis: boolean;
  canIssue: boolean;
  blockedReason: string | null;
};

export function isUsableDevisRow(row: Record<string, unknown> | null | undefined): boolean {
  if (!row) return false;
  if (String(row.quote_number ?? "").trim()) return true;
  if (row.sent_at || row.generated_at || row.storage_path || row.file_url) return true;
  return false;
}

function pickDoc(
  rows: Array<Record<string, unknown>>,
  kind: string,
): Record<string, unknown> | null {
  return rows.find((row) => String(row.kind) === kind) ?? null;
}

export async function listQuotesForInvoice(
  service: SupabaseClient,
  orgId: string,
  trainingCourseId?: string | null,
): Promise<QuoteToInvoice[]> {
  let dossiersQuery = service
    .from("formation_dossiers")
    .select(
      "id, organization_id, course_title, training_course_id, amount_ht_cents, amount_tva_cents, amount_ttc_cents, invoice_validated_at, contact_email, contact_name",
    )
    .eq("organization_id", orgId)
    .order("updated_at", { ascending: false });
  if (trainingCourseId) {
    dossiersQuery = dossiersQuery.eq("training_course_id", trainingCourseId);
  }
  const { data: dossiers, error } = await dossiersQuery;
  if (error || !dossiers?.length) return [];
  return assembleQuotes(service, dossiers);
}

export async function listQuotesForDossierRows(
  service: SupabaseClient,
  dossiers: Array<{
    id: string;
    organization_id: string;
    course_title?: string | null;
    training_course_id?: string | null;
    amount_ht_cents?: number | null;
    amount_tva_cents?: number | null;
    amount_ttc_cents?: number | null;
    contact_email?: string | null;
    contact_name?: string | null;
  }>,
): Promise<QuoteToInvoice[]> {
  if (!dossiers.length) return [];
  return assembleQuotes(service, dossiers);
}

async function assembleQuotes(
  service: SupabaseClient,
  dossiers: Array<{
    id: string;
    organization_id: string;
    course_title?: string | null;
    training_course_id?: string | null;
    amount_ht_cents?: number | null;
    amount_tva_cents?: number | null;
    amount_ttc_cents?: number | null;
    contact_email?: string | null;
    contact_name?: string | null;
  }>,
): Promise<QuoteToInvoice[]> {

  const ids = dossiers.map((d) => String(d.id));
    const docsFull = await service
    .from("formation_documents")
    .select("dossier_id, kind, sent_at, signed_at, generated_at, storage_path, file_url, quote_number, status")
    .in("dossier_id", ids)
    .in("kind", ["devis", "convention"]);
  const docs =
    docsFull.error && /quote_number|generated_at|storage_path|signed_at/i.test(docsFull.error.message)
      ? await service
          .from("formation_documents")
          .select("dossier_id, kind, sent_at, status, file_url")
          .in("dossier_id", ids)
          .in("kind", ["devis", "convention"])
      : docsFull;

  const invoices = await service
    .from("org_billing_documents")
    .select("id, number, formation_dossier_id, amount_ht_cents, status")
    .eq("doc_type", "invoice")
    .in("formation_dossier_id", ids);

  const docsByDossier = new Map<string, Array<Record<string, unknown>>>();
  for (const row of docs.data ?? []) {
    const key = String(row.dossier_id);
    const list = docsByDossier.get(key) ?? [];
    list.push(row as Record<string, unknown>);
    docsByDossier.set(key, list);
  }
  const invoicesByDossier = new Map<string, Array<{ id: string; number: string | null; ht: number }>>();
  for (const row of invoices.data ?? []) {
    if (!row.formation_dossier_id) continue;
    if (String(row.status) === "cancelled" || String(row.status) === "draft") continue;
    const key = String(row.formation_dossier_id);
    const list = invoicesByDossier.get(key) ?? [];
    list.push({
      id: String(row.id),
      number: row.number ? String(row.number) : null,
      ht: Math.round(Number(row.amount_ht_cents ?? 0)),
    });
    invoicesByDossier.set(key, list);
  }

  const out: QuoteToInvoice[] = [];
  for (const d of dossiers) {
    const dossierDocs = docsByDossier.get(String(d.id)) ?? [];
    const devis = pickDoc(dossierDocs, "devis");
    const convention = pickDoc(dossierDocs, "convention");
    const ht = Math.round(Number(d.amount_ht_cents ?? 0));
    const tva = d.amount_tva_cents != null ? Math.round(Number(d.amount_tva_cents)) : 0;
    const ttc = d.amount_ttc_cents != null ? Math.round(Number(d.amount_ttc_cents)) : ht + tva;
    const billedRows = invoicesByDossier.get(String(d.id)) ?? [];
    const billedHtCents = billedRows.reduce((sum, row) => sum + row.ht, 0);
    const last = billedRows[billedRows.length - 1] ?? null;
    const conventionSentAt = convention?.sent_at ? String(convention.sent_at) : null;
    const hasDevis = isUsableDevisRow(devis);
    const gate = quoteIssueGate({
      hasDevis,
      conventionSentAt,
      amountHtCents: ht,
      amountTvaCents: tva,
      amountTtcCents: ttc,
      billedHtCents,
      buyerKind: "professionnel",
    });
    out.push({
      dossierId: String(d.id),
      orgId: String(d.organization_id),
      trainingCourseId: d.training_course_id ? String(d.training_course_id) : null,
      courseTitle: String(d.course_title || "Formation").trim() || "Formation",
      quoteNumber: devis?.quote_number ? String(devis.quote_number) : null,
      devisSentAt: devis?.sent_at ? String(devis.sent_at) : null,
      devisSignedAt: devis?.signed_at ? String(devis.signed_at) : null,
      conventionSentAt,
      conventionSignedAt: convention?.signed_at ? String(convention.signed_at) : null,
      contactEmail: d.contact_email ? String(d.contact_email) : null,
      contactName: d.contact_name ? String(d.contact_name) : null,
      amountHtCents: ht,
      amountTvaCents: tva,
      amountTtcCents: ttc,
      billedHtCents,
      invoiceId: last?.id ?? null,
      invoiceNumber: last?.number ?? null,
      hasDevis,
      canIssue: gate.canIssue,
      blockedReason: hasDevis ? gate.blockedReason : "Créez d’abord le devis depuis ce compte.",
    });
  }
  return out;
}

export function resolveBuyerKind(value: unknown): BuyerKind {
  return isBuyerKind(value) ? value : "professionnel";
}
