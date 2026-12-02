import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isSaleType,
  isVatMode,
  tvaCentsForMode,
  vatModeFromAmounts,
  type VatMode,
} from "@/lib/billing/amounts";
import { buildOrgInvoicePdf } from "@/lib/billing/invoice-pdf";
import { listQuotesForInvoice } from "@/lib/billing/quotes-to-invoice";
import { buildActivityRow } from "@/lib/control/policy";
import { uploadFormationPdf } from "@/lib/formation-documents/storage";

export type IssueOrgInvoiceInput = {
  orgId: string;
  actorUserId?: string | null;
  objectLabel: string;
  htCents: number;
  vatMode: VatMode;
  saleType: "formation" | "plateforme" | "open_badges" | "tests";
  trainingCourseId?: string | null;
  dueInDays?: number;
  tvaCents?: number;
  ttcCents?: number;
  formationDossierId?: string | null;
  quoteNumber?: string | null;
  opcoHtCents?: number;
};

export type IssueOrgInvoiceResult =
  | {
      ok: true;
      id: string;
      number: string;
      amount_ht_cents: number;
      amount_tva_cents: number;
      amount_ttc_cents: number;
    }
  | { ok: false; error: string; code: string };

async function allocateInvoiceNumber(service: SupabaseClient): Promise<string> {
  const { data: ofRow } = await service
    .from("of_settings")
    .select("id, invoice_prefix, invoice_next_seq")
    .limit(1)
    .maybeSingle();

  const prefix = String(ofRow?.invoice_prefix || "FAC");
  let seq = Number(ofRow?.invoice_next_seq || 0);
  if (!Number.isFinite(seq) || seq < 1) seq = 1;

  if (ofRow?.id) {
    await service
      .from("of_settings")
      .update({ invoice_next_seq: seq + 1, updated_at: new Date().toISOString() })
      .eq("id", ofRow.id);
  } else {
    const { count } = await service
      .from("org_billing_documents")
      .select("id", { count: "exact", head: true })
      .eq("doc_type", "invoice");
    seq = (count ?? 0) + 1;
  }

  return `${prefix}${String(seq).padStart(5, "0")}`;
}

export async function issueOrgInvoice(
  service: SupabaseClient,
  input: IssueOrgInvoiceInput,
): Promise<IssueOrgInvoiceResult> {
  const objectLabel = String(input.objectLabel || "").trim();
  if (objectLabel.length < 2) {
    return { ok: false, error: "Indiquez l'objet de la facture.", code: "object_required" };
  }
  const ht = Math.round(Number(input.htCents) || 0);
  if (ht <= 0) {
    return { ok: false, error: "Montant HT obligatoire.", code: "amount_required" };
  }
  if (!isVatMode(input.vatMode)) {
    return { ok: false, error: "Choisissez le régime de TVA.", code: "vat_required" };
  }
  if (!isSaleType(input.saleType)) {
    return { ok: false, error: "Type de vente invalide.", code: "sale_type" };
  }

  const { data: org } = await service
    .from("organizations")
    .select("id, name, siret, address_line, address_zip, address_city")
    .eq("id", input.orgId)
    .maybeSingle();
  if (!org) return { ok: false, error: "Organisation introuvable.", code: "org_not_found" };

  const tva =
    input.tvaCents != null ? Math.max(0, Math.round(input.tvaCents)) : tvaCentsForMode(ht, input.vatMode);
  const ttc =
    input.ttcCents != null ? Math.max(ht, Math.round(input.ttcCents)) : ht + tva;
  const number = await allocateInvoiceNumber(service);
  const issuedAt = new Date();
  const dueDays = Number.isFinite(input.dueInDays) ? Math.max(1, Math.round(input.dueInDays ?? 30)) : 30;
  const dueAt = new Date(issuedAt.getTime() + dueDays * 24 * 60 * 60 * 1000);

  const stub: Record<string, unknown> = {
    format: "byound-pdf",
    status: "internal",
    note: "PDF interne Byound — pas une transmission PDP",
    vat_mode: input.vatMode,
    object_label: objectLabel,
    training_course_id: input.trainingCourseId ?? null,
    quote_number: input.quoteNumber ?? null,
    formation_dossier_id: input.formationDossierId ?? null,
  };

  const insertRow: Record<string, unknown> = {
    org_id: input.orgId,
    doc_type: "invoice",
    number,
    status: "issued",
    issued_at: issuedAt.toISOString(),
    due_at: dueAt.toISOString(),
    amount_ht_cents: ht,
    amount_tva_cents: tva,
    amount_ttc_cents: ttc,
    sale_type: input.saleType,
    opco_ht_cents: Math.max(0, Math.round(input.opcoHtCents ?? 0)),
    immutable: true,
    e_invoice_export_stub: stub,
    formation_dossier_id: input.formationDossierId ?? null,
  };

  let { data: billing, error: billErr } = await service
    .from("org_billing_documents")
    .insert(insertRow)
    .select("id, number")
    .single();

  if (billErr && /amount_tva_cents|immutable|e_invoice_export_stub|formation_dossier_id/i.test(billErr.message)) {
    delete insertRow.amount_tva_cents;
    delete insertRow.immutable;
    delete insertRow.e_invoice_export_stub;
    if (/formation_dossier_id/i.test(billErr.message)) delete insertRow.formation_dossier_id;
    ({ data: billing, error: billErr } = await service
      .from("org_billing_documents")
      .insert(insertRow)
      .select("id, number")
      .single());
  }

  if (billErr || !billing) {
    return {
      ok: false,
      error: billErr?.message || "Création facture impossible",
      code: "insert_failed",
    };
  }

  await service.from("org_billing_lines").insert({
    document_id: billing.id,
    label: objectLabel,
    quantity: 1,
    unit_price_ht_cents: ht,
    tva_rate_bps: input.vatMode === "standard_20" ? 2000 : 0,
    amount_ht_cents: ht,
    amount_tva_cents: tva,
    amount_ttc_cents: ttc,
    sort_order: 0,
  });

  const pdf = buildOrgInvoicePdf({
    number,
    issuedAt,
    dueAt,
    objectLabel,
    htCents: ht,
    tvaCents: tva,
    ttcCents: ttc,
    vatMode: input.vatMode,
    quoteNumber: input.quoteNumber ?? null,
    client: {
      name: String(org.name || "Client"),
      siret: org.siret ? String(org.siret) : null,
      addressLine: org.address_line ? String(org.address_line) : null,
      addressZip: org.address_zip ? String(org.address_zip) : null,
      addressCity: org.address_city ? String(org.address_city) : null,
    },
  });

  const uploaded = await uploadFormationPdf(service, {
    dossierId: String(billing.id),
    kind: `facture-${number}`,
    buffer: pdf,
  });
  if (uploaded.ok) {
    stub.pdf_bucket = uploaded.bucket;
    stub.pdf_path = uploaded.path;
    stub.file_url = uploaded.fileUrl;
    const { error: stubErr } = await service
      .from("org_billing_documents")
      .update({ e_invoice_export_stub: stub })
      .eq("id", billing.id);
    if (stubErr) {
      console.warn("[invoice] pdf stub:", stubErr.message);
    }
  }

  if (input.actorUserId) {
    await service.from("org_activity").insert(
      buildActivityRow({
        orgId: input.orgId,
        actorUserId: input.actorUserId,
        actorType: "byound_on_behalf",
        action: "issue_invoice",
        payload: {
          billing_document_id: billing.id,
          number,
          amount_ht_cents: ht,
          object_label: objectLabel,
          quote_number: input.quoteNumber ?? null,
          formation_dossier_id: input.formationDossierId ?? null,
        },
      }),
    );
  }

  return {
    ok: true,
    id: String(billing.id),
    number,
    amount_ht_cents: ht,
    amount_tva_cents: tva,
    amount_ttc_cents: ttc,
  };
}

export async function issueInvoiceFromDossierQuote(
  service: SupabaseClient,
  params: { orgId: string; dossierId: string; actorUserId?: string | null },
): Promise<IssueOrgInvoiceResult> {
  const quotes = await listQuotesForInvoice(service, params.orgId);
  const quote = quotes.find((row) => row.dossierId === params.dossierId);
  if (!quote) {
    return { ok: false, error: "Devis introuvable pour ce compte.", code: "quote_not_found" };
  }
  if (!quote.canIssue) {
    return {
      ok: false,
      error: quote.blockedReason || "Ce devis ne peut pas encore être facturé.",
      code: "quote_blocked",
    };
  }

  const { data: dossier } = await service
    .from("formation_dossiers")
    .select("id, bpf_funder_type, funding_type")
    .eq("id", params.dossierId)
    .maybeSingle();

  const vatMode = vatModeFromAmounts(quote.amountHtCents, quote.amountTvaCents);
  const opcoHt =
    dossier?.funding_type === "opco" || dossier?.bpf_funder_type === "opco"
      ? quote.amountHtCents
      : 0;

  const issued = await issueOrgInvoice(service, {
    orgId: params.orgId,
    actorUserId: params.actorUserId,
    objectLabel: quote.courseTitle,
    htCents: quote.amountHtCents,
    tvaCents: quote.amountTvaCents,
    ttcCents: quote.amountTtcCents,
    vatMode,
    saleType: "formation",
    trainingCourseId: quote.trainingCourseId,
    formationDossierId: quote.dossierId,
    quoteNumber: quote.quoteNumber,
    opcoHtCents: opcoHt,
  });
  if (!issued.ok) return issued;

  const now = new Date().toISOString();
  const dossierPatch = await service
    .from("formation_dossiers")
    .update({
      invoice_validated_at: now,
      invoice_validated_by: params.actorUserId ?? null,
      updated_at: now,
    })
    .eq("id", params.dossierId);
  if (dossierPatch.error && /invoice_validated/i.test(dossierPatch.error.message)) {
    await service
      .from("formation_dossiers")
      .update({ updated_at: now })
      .eq("id", params.dossierId);
  }

  await service.from("formation_events").insert({
    dossier_id: params.dossierId,
    event_type: "invoice_issued",
    actor_user_id: params.actorUserId ?? null,
    payload: { billing_document_id: issued.id, number: issued.number, from: "quote" },
  });

  return issued;
}

export function invoiceStub(row: { e_invoice_export_stub?: unknown } | null | undefined): Record<string, unknown> {
  const raw = row?.e_invoice_export_stub;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return {};
}

export function invoicePdfRef(row: { e_invoice_export_stub?: unknown } | null | undefined): {
  bucket: string | null;
  path: string | null;
  fileUrl: string | null;
} {
  const stub = invoiceStub(row);
  return {
    bucket: stub.pdf_bucket ? String(stub.pdf_bucket) : null,
    path: stub.pdf_path ? String(stub.pdf_path) : null,
    fileUrl: stub.file_url ? String(stub.file_url) : null,
  };
}
