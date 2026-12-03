import type { SupabaseClient } from "@supabase/supabase-js";
import { invoiceStub } from "@/lib/billing/issue-org-invoice";
import { listQuotesForDossierRows, type QuoteToInvoice } from "@/lib/billing/quotes-to-invoice";
import type { ClientDocumentRow } from "@/lib/entreprise/contract-documents";
import { isVisibleClientDocument } from "@/lib/entreprise/contract-documents";

export type PersonBillingParty = "btoc" | "expert";

export type PersonBilling = {
  quotes: QuoteToInvoice[];
  documents: ClientDocumentRow[];
};

function uniq(ids: string[]) {
  return [...new Set(ids.filter(Boolean))];
}

export async function listPersonDossiers(
  service: SupabaseClient,
  input: { personId: string; email?: string | null; party: PersonBillingParty },
) {
  const ids = new Set<string>();

  const { data: memberships } = await service
    .from("org_memberships")
    .select("org_id")
    .eq("user_id", input.personId);
  const orgIds = uniq((memberships ?? []).map((row) => String(row.org_id ?? "")));
  if (orgIds.length) {
    const { data: orgDossiers } = await service
      .from("formation_dossiers")
      .select("id")
      .in("organization_id", orgIds);
    for (const row of orgDossiers ?? []) ids.add(String(row.id));
  }

  const { data: participants } = await service
    .from("formation_participants")
    .select("dossier_id")
    .eq("profile_id", input.personId);
  for (const row of participants ?? []) {
    if (row.dossier_id) ids.add(String(row.dossier_id));
  }

  const email = String(input.email ?? "").trim();
  if (email) {
    const { data: byEmail } = await service
      .from("formation_dossiers")
      .select("id")
      .ilike("contact_email", email);
    for (const row of byEmail ?? []) ids.add(String(row.id));
  }

  if (!ids.size) return [];
  const { data: dossiers } = await service
    .from("formation_dossiers")
    .select(
      "id, organization_id, course_title, training_course_id, amount_ht_cents, amount_tva_cents, amount_ttc_cents, contact_email, contact_name",
    )
    .in("id", [...ids]);
  return dossiers ?? [];
}

export async function listPersonBilling(
  service: SupabaseClient,
  input: { personId: string; email?: string | null; party: PersonBillingParty },
): Promise<PersonBilling> {
  const dossiers = await listPersonDossiers(service, input);
  const quotes = await listQuotesForDossierRows(
    service,
    dossiers.map((row) => ({
      id: String(row.id),
      organization_id: String(row.organization_id),
      course_title: row.course_title,
      training_course_id: row.training_course_id,
      amount_ht_cents: row.amount_ht_cents,
      amount_tva_cents: row.amount_tva_cents,
      amount_ttc_cents: row.amount_ttc_cents,
      contact_email: row.contact_email,
      contact_name: row.contact_name,
    })),
  );

  const documents: ClientDocumentRow[] = [];
  const dossierIds = dossiers.map((row) => String(row.id));
  const titleByDossier = new Map(
    dossiers.map((row) => [String(row.id), String(row.course_title || "Formation").trim() || "Formation"]),
  );
  const htByDossier = new Map(
    dossiers.map((row) => [
      String(row.id),
      row.amount_ht_cents != null ? Math.round(Number(row.amount_ht_cents)) : null,
    ]),
  );
  const orgByDossier = new Map(dossiers.map((row) => [String(row.id), String(row.organization_id)]));

  if (dossierIds.length) {
    const docsFull = await service
      .from("formation_documents")
      .select("id, dossier_id, kind, sent_at, quote_number, title")
      .in("dossier_id", dossierIds)
      .in("kind", ["devis", "convention", "facture"]);
    const docs =
      docsFull.error && /quote_number/i.test(docsFull.error.message)
        ? await service
            .from("formation_documents")
            .select("id, dossier_id, kind, sent_at, title")
            .in("dossier_id", dossierIds)
            .in("kind", ["devis", "convention", "facture"])
        : docsFull;

    for (const row of docs.data ?? []) {
      const kind = String(row.kind);
      if (kind !== "devis" && kind !== "convention") continue;
      if (!isVisibleClientDocument({ kind, sentAt: row.sent_at ? String(row.sent_at) : null })) continue;
      const dossierId = String(row.dossier_id);
      documents.push({
        id: String(row.id),
        kind,
        title: kind === "devis" ? "Devis" : "Convention de formation",
        number: "quote_number" in row && row.quote_number ? String(row.quote_number) : null,
        courseTitle: titleByDossier.get(dossierId) || "Formation",
        issuedAt: row.sent_at ? String(row.sent_at) : null,
        amountHtCents: htByDossier.get(dossierId) ?? null,
        href: `/api/super-admin/crm/formation-dossiers/${dossierId}/documents/${kind}/pdf`,
      });
    }

    const invoices = await service
      .from("org_billing_documents")
      .select("id, number, issued_at, amount_ht_cents, formation_dossier_id, org_id, e_invoice_export_stub")
      .eq("doc_type", "invoice")
      .in("formation_dossier_id", dossierIds)
      .order("issued_at", { ascending: false });

    for (const row of invoices.data ?? []) {
      const stub = invoiceStub(row);
      const dossierId = row.formation_dossier_id ? String(row.formation_dossier_id) : "";
      const orgId = String(row.org_id || orgByDossier.get(dossierId) || "");
      documents.push({
        id: String(row.id),
        kind: "invoice",
        title: "Facture",
        number: row.number ? String(row.number) : null,
        courseTitle: stub.object_label ? String(stub.object_label) : titleByDossier.get(dossierId) || "Facture",
        issuedAt: row.issued_at ? String(row.issued_at) : null,
        amountHtCents: row.amount_ht_cents != null ? Math.round(Number(row.amount_ht_cents)) : null,
        href: orgId ? `/api/super/comptes-clients/${orgId}/invoices/${row.id}/pdf` : "#",
      });
    }
  }

  documents.sort((a, b) => {
    const da = a.issuedAt ? Date.parse(a.issuedAt) : 0;
    const db = b.issuedAt ? Date.parse(b.issuedAt) : 0;
    return db - da;
  });

  return { quotes, documents };
}
