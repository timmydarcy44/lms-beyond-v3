import type { SupabaseClient } from "@supabase/supabase-js";

export type QuoteToInvoice = {
  dossierId: string;
  trainingCourseId: string | null;
  courseTitle: string;
  quoteNumber: string | null;
  devisSentAt: string | null;
  conventionSentAt: string | null;
  amountHtCents: number;
  amountTvaCents: number;
  amountTtcCents: number;
  invoiceId: string | null;
  invoiceNumber: string | null;
  canIssue: boolean;
  blockedReason: string | null;
};

function pickDoc(
  rows: Array<Record<string, unknown>>,
  kind: string,
): Record<string, unknown> | null {
  return rows.find((row) => String(row.kind) === kind) ?? null;
}

export function quoteIssueGate(input: {
  hasDevis: boolean;
  conventionSentAt: string | null;
  amountHtCents: number;
  invoiceId: string | null;
}): { canIssue: boolean; blockedReason: string | null } {
  if (input.invoiceId) {
    return { canIssue: false, blockedReason: "Facture déjà émise pour ce devis." };
  }
  if (!input.hasDevis) {
    return { canIssue: false, blockedReason: "Aucun devis sur ce dossier." };
  }
  if (!input.conventionSentAt) {
    return { canIssue: false, blockedReason: "La convention n’a pas encore été envoyée." };
  }
  if (input.amountHtCents <= 0) {
    return { canIssue: false, blockedReason: "Montant HT manquant sur le devis." };
  }
  return { canIssue: true, blockedReason: null };
}

export async function listQuotesForInvoice(
  service: SupabaseClient,
  orgId: string,
  trainingCourseId?: string | null,
): Promise<QuoteToInvoice[]> {
  let dossiersQuery = service
    .from("formation_dossiers")
    .select(
      "id, course_title, training_course_id, amount_ht_cents, amount_tva_cents, amount_ttc_cents, invoice_validated_at",
    )
    .eq("organization_id", orgId)
    .order("updated_at", { ascending: false });
  if (trainingCourseId) {
    dossiersQuery = dossiersQuery.eq("training_course_id", trainingCourseId);
  }
  const { data: dossiers, error } = await dossiersQuery;
  if (error || !dossiers?.length) return [];

  const ids = dossiers.map((d) => String(d.id));
  const docsFull = await service
    .from("formation_documents")
    .select("dossier_id, kind, sent_at, quote_number, status")
    .in("dossier_id", ids)
    .in("kind", ["devis", "convention"]);
  const docs =
    docsFull.error && /quote_number/i.test(docsFull.error.message)
      ? await service
          .from("formation_documents")
          .select("dossier_id, kind, sent_at, status")
          .in("dossier_id", ids)
          .in("kind", ["devis", "convention"])
      : docsFull;

  const invoices = await service
    .from("org_billing_documents")
    .select("id, number, formation_dossier_id")
    .eq("org_id", orgId)
    .eq("doc_type", "invoice")
    .in("formation_dossier_id", ids);

  const docsByDossier = new Map<string, Array<Record<string, unknown>>>();
  for (const row of docs.data ?? []) {
    const key = String(row.dossier_id);
    const list = docsByDossier.get(key) ?? [];
    list.push(row as Record<string, unknown>);
    docsByDossier.set(key, list);
  }
  const invoiceByDossier = new Map<string, { id: string; number: string | null }>();
  for (const row of invoices.data ?? []) {
    if (!row.formation_dossier_id) continue;
    invoiceByDossier.set(String(row.formation_dossier_id), {
      id: String(row.id),
      number: row.number ? String(row.number) : null,
    });
  }

  const out: QuoteToInvoice[] = [];
  for (const d of dossiers) {
    const dossierDocs = docsByDossier.get(String(d.id)) ?? [];
    const devis = pickDoc(dossierDocs, "devis");
    const convention = pickDoc(dossierDocs, "convention");
    const ht = Math.round(Number(d.amount_ht_cents ?? 0));
    const tva = d.amount_tva_cents != null ? Math.round(Number(d.amount_tva_cents)) : 0;
    const ttc =
      d.amount_ttc_cents != null ? Math.round(Number(d.amount_ttc_cents)) : ht + tva;
    const billed = invoiceByDossier.get(String(d.id)) ?? null;
    const conventionSentAt = convention?.sent_at ? String(convention.sent_at) : null;
    const gate = quoteIssueGate({
      hasDevis: Boolean(devis),
      conventionSentAt,
      amountHtCents: ht,
      invoiceId: billed?.id ?? (d.invoice_validated_at ? "validated" : null),
    });
    if (!devis && !convention) continue;
    out.push({
      dossierId: String(d.id),
      trainingCourseId: d.training_course_id ? String(d.training_course_id) : null,
      courseTitle: String(d.course_title || "Formation").trim() || "Formation",
      quoteNumber: devis?.quote_number ? String(devis.quote_number) : null,
      devisSentAt: devis?.sent_at ? String(devis.sent_at) : null,
      conventionSentAt,
      amountHtCents: ht,
      amountTvaCents: tva,
      amountTtcCents: ttc,
      invoiceId: billed && billed.id !== "validated" ? billed.id : null,
      invoiceNumber: billed?.number ?? null,
      canIssue: gate.canIssue,
      blockedReason: gate.blockedReason,
    });
  }
  return out;
}
