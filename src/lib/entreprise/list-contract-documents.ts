import type { SupabaseClient } from "@supabase/supabase-js";
import { invoiceStub } from "@/lib/billing/issue-org-invoice";
import {
  isVisibleClientDocument,
  type ClientDocumentRow,
} from "@/lib/entreprise/contract-documents";

export async function listOrgContractDocuments(
  service: SupabaseClient,
  orgId: string,
): Promise<ClientDocumentRow[]> {
  const { data: dossiers } = await service
    .from("formation_dossiers")
    .select("id, course_title, amount_ht_cents")
    .eq("organization_id", orgId);

  const dossierIds = (dossiers ?? []).map((d) => String(d.id));
  const titleByDossier = new Map(
    (dossiers ?? []).map((d) => [
      String(d.id),
      String(d.course_title || "Formation").trim() || "Formation",
    ]),
  );
  const htByDossier = new Map(
    (dossiers ?? []).map((d) => [
      String(d.id),
      d.amount_ht_cents != null ? Math.round(Number(d.amount_ht_cents)) : null,
    ]),
  );

  const items: ClientDocumentRow[] = [];

  if (dossierIds.length) {
    const docsFull = await service
      .from("formation_documents")
      .select("id, dossier_id, kind, sent_at, quote_number, title")
      .in("dossier_id", dossierIds)
      .in("kind", ["devis", "convention"]);
    const docs =
      docsFull.error && /quote_number/i.test(docsFull.error.message)
        ? await service
            .from("formation_documents")
            .select("id, dossier_id, kind, sent_at, title")
            .in("dossier_id", dossierIds)
            .in("kind", ["devis", "convention"])
        : docsFull;

    for (const row of docs.data ?? []) {
      const kind = String(row.kind);
      if (kind !== "devis" && kind !== "convention") continue;
      if (!isVisibleClientDocument({ kind, sentAt: row.sent_at ? String(row.sent_at) : null })) {
        continue;
      }
      const dossierId = String(row.dossier_id);
      items.push({
        id: String(row.id),
        kind,
        title: kind === "devis" ? "Devis" : "Convention de formation",
        number: "quote_number" in row && row.quote_number ? String(row.quote_number) : null,
        courseTitle: titleByDossier.get(dossierId) || "Formation",
        issuedAt: row.sent_at ? String(row.sent_at) : null,
        amountHtCents: htByDossier.get(dossierId) ?? null,
        href: `/api/dashboard/entreprise/documents/${kind}/${dossierId}/pdf`,
      });
    }
  }

  const invoicesFull = await service
    .from("org_billing_documents")
    .select("id, number, issued_at, amount_ht_cents, e_invoice_export_stub")
    .eq("org_id", orgId)
    .eq("doc_type", "invoice")
    .order("issued_at", { ascending: false });
  const invoices =
    invoicesFull.error && /e_invoice_export_stub/i.test(invoicesFull.error.message)
      ? await service
          .from("org_billing_documents")
          .select("id, number, issued_at, amount_ht_cents")
          .eq("org_id", orgId)
          .eq("doc_type", "invoice")
          .order("issued_at", { ascending: false })
      : invoicesFull;

  for (const row of invoices.data ?? []) {
    const stub = invoiceStub(row);
    items.push({
      id: String(row.id),
      kind: "invoice",
      title: "Facture",
      number: row.number ? String(row.number) : null,
      courseTitle: stub.object_label ? String(stub.object_label) : "Facture",
      issuedAt: row.issued_at ? String(row.issued_at) : null,
      amountHtCents:
        row.amount_ht_cents != null ? Math.round(Number(row.amount_ht_cents)) : null,
      href: `/api/dashboard/entreprise/factures/${row.id}/pdf`,
    });
  }

  items.sort((a, b) => {
    const da = a.issuedAt ? Date.parse(a.issuedAt) : 0;
    const db = b.issuedAt ? Date.parse(b.issuedAt) : 0;
    return db - da;
  });
  return items;
}
