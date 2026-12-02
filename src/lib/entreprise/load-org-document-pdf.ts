import type { SupabaseClient } from "@supabase/supabase-js";
import { invoicePdfRef } from "@/lib/billing/issue-org-invoice";
import { isVisibleClientDocument } from "@/lib/entreprise/contract-documents";
import { loadDossierDocContext } from "@/lib/formation-documents/context";
import { buildFormationDocumentPdf } from "@/lib/formation-documents/pdf";
import { downloadFormationPdf } from "@/lib/formation-documents/storage";
import { resolveFormationPdfBuffer } from "@/lib/formation-documents/vault";

export async function loadOrgFormationPdf(
  service: SupabaseClient,
  params: { orgId: string; kind: "devis" | "convention"; dossierId: string },
): Promise<Buffer | null> {
  const { data: dossier } = await service
    .from("formation_dossiers")
    .select("id, organization_id")
    .eq("id", params.dossierId)
    .maybeSingle();
  if (!dossier || String(dossier.organization_id) !== params.orgId) return null;

  const docFull = await service
    .from("formation_documents")
    .select("id, kind, sent_at, file_url, storage_bucket, storage_path")
    .eq("dossier_id", params.dossierId)
    .eq("kind", params.kind)
    .maybeSingle();
  const doc =
    docFull.error && /storage_(bucket|path)/i.test(docFull.error.message)
      ? (
          await service
            .from("formation_documents")
            .select("id, kind, sent_at, file_url")
            .eq("dossier_id", params.dossierId)
            .eq("kind", params.kind)
            .maybeSingle()
        ).data
      : docFull.data;
  if (
    !doc ||
    !isVisibleClientDocument({ kind: params.kind, sentAt: doc.sent_at ? String(doc.sent_at) : null })
  ) {
    return null;
  }
  const stored = await downloadFormationPdf(service, {
    bucket: "storage_bucket" in doc && doc.storage_bucket ? String(doc.storage_bucket) : null,
    path: "storage_path" in doc && doc.storage_path ? String(doc.storage_path) : null,
    fileUrl: doc.file_url ? String(doc.file_url) : null,
  });
  if (stored?.length) return stored;
  const docCtx = await loadDossierDocContext(service, params.dossierId);
  if (!docCtx) return null;
  const { buffer } = await resolveFormationPdfBuffer(service, {
    kind: params.kind,
    ctx: docCtx,
    buildFallback: () => buildFormationDocumentPdf({ ctx: docCtx, kind: params.kind }),
  });
  return buffer?.length ? buffer : null;
}

export async function loadOrgInvoicePdf(
  service: SupabaseClient,
  params: { orgId: string; invoiceId: string },
): Promise<{ buffer: Buffer; number: string } | null> {
  const { data: row } = await service
    .from("org_billing_documents")
    .select("id, number, org_id, doc_type, e_invoice_export_stub")
    .eq("id", params.invoiceId)
    .eq("org_id", params.orgId)
    .eq("doc_type", "invoice")
    .maybeSingle();
  if (!row) return null;
  const pdf = await downloadFormationPdf(service, invoicePdfRef(row));
  if (!pdf) return null;
  return { buffer: pdf, number: String(row.number || params.invoiceId) };
}
