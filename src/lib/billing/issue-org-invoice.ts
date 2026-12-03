import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isSaleType,
  isVatMode,
  tvaCentsForMode,
  vatModeFromAmounts,
  type VatMode,
} from "@/lib/billing/amounts";
import {
  installmentLabel,
  isBuyerKind,
  type BuyerKind,
  type InstallmentKind,
  type InvoiceInstallment,
  type PaymentMode,
} from "@/lib/billing/installments";
import { buildFactureHtmlDocument } from "@/lib/billing/invoice-html";
import { loadInvoiceSheetExtras } from "@/lib/billing/invoice-sheet-extras";
import { buildOrgInvoicePdf } from "@/lib/billing/invoice-pdf";
import { quoteIssueGate } from "@/lib/billing/installments";
import { listQuotesForInvoice } from "@/lib/billing/quotes-to-invoice";
import { mergeOfSettingsIntoCompany } from "@/lib/company";
import { buildActivityRow } from "@/lib/control/policy";
import { loadDossierDocContext } from "@/lib/formation-documents/context";
import { renderHtmlToPdf } from "@/lib/formation-documents/html-pdf";
import { sendOrgTrackedEmail } from "@/lib/email/org-outbound";
import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import {
  buildEdgeEmailShell,
  edgeEmailParagraph,
  escapeEdgeEmailHtml,
} from "@/lib/emails/edge-email-shell";
import { formatEuro } from "@/lib/money/format-euro";
import { downloadFormationPdf, uploadFormationPdf } from "@/lib/formation-documents/storage";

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
  buyerKind?: BuyerKind;
  installmentKind?: InstallmentKind;
  htmlPdf?: Buffer | null;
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
    buyer_kind: input.buyerKind ?? "professionnel",
    installment_kind: input.installmentKind ?? "full",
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
    buyer_kind: input.buyerKind ?? "professionnel",
    installment_kind: input.installmentKind ?? "full",
    immutable: true,
    e_invoice_export_stub: stub,
    formation_dossier_id: input.formationDossierId ?? null,
  };

  let { data: billing, error: billErr } = await service
    .from("org_billing_documents")
    .insert(insertRow)
    .select("id, number")
    .single();

  if (billErr && /amount_tva_cents|immutable|e_invoice_export_stub|formation_dossier_id|buyer_kind|installment_kind/i.test(billErr.message)) {
    delete insertRow.amount_tva_cents;
    delete insertRow.immutable;
    delete insertRow.e_invoice_export_stub;
    if (/formation_dossier_id/i.test(billErr.message)) delete insertRow.formation_dossier_id;
    if (/buyer_kind/i.test(billErr.message)) delete insertRow.buyer_kind;
    if (/installment_kind/i.test(billErr.message)) delete insertRow.installment_kind;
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

  const pdf =
    input.htmlPdf && input.htmlPdf.length > 0
      ? input.htmlPdf
      : buildOrgInvoicePdf({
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

async function prepareQuoteInvoice(
  service: SupabaseClient,
  params: {
    orgId: string;
    dossierId: string;
    buyerKind: BuyerKind;
    mode?: PaymentMode;
    depositHtCents?: number | null;
  },
) {
  const quotes = await listQuotesForInvoice(service, params.orgId);
  const quote = quotes.find((row) => row.dossierId === params.dossierId);
  if (!quote) {
    return { ok: false as const, error: "Devis introuvable pour ce compte.", code: "quote_not_found" };
  }
  const gate = quoteIssueGate({
    hasDevis: quote.hasDevis,
    conventionSentAt: quote.conventionSentAt,
    amountHtCents: quote.amountHtCents,
    amountTvaCents: quote.amountTvaCents,
    amountTtcCents: quote.amountTtcCents,
    billedHtCents: quote.billedHtCents,
    buyerKind: params.buyerKind,
    mode: params.mode,
    depositHtCents: params.depositHtCents,
  });
  if (!gate.canIssue || !gate.installment) {
    return {
      ok: false as const,
      error: gate.blockedReason || "Ce devis ne peut pas encore être facturé.",
      code: "quote_blocked",
    };
  }
  const vatMode = vatModeFromAmounts(quote.amountHtCents, quote.amountTvaCents);
  const issuedAt = new Date();
  const dueAt = new Date(issuedAt.getTime() + 30 * 24 * 60 * 60 * 1000);
  const ctx = await loadDossierDocContext(service, params.dossierId);
  const { data: ofRow } = await service.from("of_settings").select("*").limit(1).maybeSingle();
  const company = mergeOfSettingsIntoCompany(ofRow as Record<string, unknown> | null);
  const extras = ctx
    ? await loadInvoiceSheetExtras(service, ctx, ofRow as Record<string, unknown> | null)
    : null;
  const html = ctx
    ? buildFactureHtmlDocument(ctx, {
        number: "APERÇU",
        issuedAt,
        dueAt,
        quoteNumber: quote.quoteNumber,
        buyerKind: params.buyerKind,
        installment: gate.installment,
        vatMode,
        preview: true,
        company,
        dueDays: 30,
        ...(extras ?? {}),
      })
    : null;
  return { ok: true as const, quote, gate, vatMode, issuedAt, dueAt, ctx, company, extras, html };
}

export async function previewInvoiceFromDossierQuote(
  service: SupabaseClient,
  params: {
    orgId: string;
    dossierId: string;
    buyerKind: BuyerKind;
    mode?: PaymentMode;
    depositHtCents?: number | null;
  },
) {
  const prepared = await prepareQuoteInvoice(service, params);
  if (!prepared.ok) return prepared;
  return {
    ok: true as const,
    html: prepared.html,
    installment: prepared.gate.installment,
    quote: prepared.quote,
    buyerKind: params.buyerKind,
  };
}

export async function issueInvoiceFromDossierQuote(
  service: SupabaseClient,
  params: {
    orgId: string;
    dossierId: string;
    actorUserId?: string | null;
    buyerKind: BuyerKind;
    mode?: PaymentMode;
    depositHtCents?: number | null;
  },
): Promise<IssueOrgInvoiceResult> {
  const prepared = await prepareQuoteInvoice(service, params);
  if (!prepared.ok) return prepared;
  const { quote, gate, vatMode, issuedAt, dueAt, ctx, company, extras } = prepared;
  const installment = gate.installment!;

  const { data: dossier } = await service
    .from("formation_dossiers")
    .select("id, bpf_funder_type, funding_type")
    .eq("id", params.dossierId)
    .maybeSingle();

  const opcoHt =
    params.buyerKind === "professionnel" &&
    (dossier?.funding_type === "opco" || dossier?.bpf_funder_type === "opco")
      ? installment.htCents
      : 0;

  const issued = await issueOrgInvoice(service, {
    orgId: params.orgId,
    actorUserId: params.actorUserId,
    objectLabel: `${installmentLabel(installment.kind)} — ${quote.courseTitle}`,
    htCents: installment.htCents,
    tvaCents: installment.tvaCents,
    ttcCents: installment.ttcCents,
    vatMode,
    saleType: "formation",
    trainingCourseId: quote.trainingCourseId,
    formationDossierId: quote.dossierId,
    quoteNumber: quote.quoteNumber,
    opcoHtCents: opcoHt,
    buyerKind: params.buyerKind,
    installmentKind: installment.kind,
  });
  if (!issued.ok) return issued;

  if (ctx) {
    const numberedHtml = buildFactureHtmlDocument(ctx, {
      number: issued.number,
      issuedAt,
      dueAt,
      quoteNumber: quote.quoteNumber,
      buyerKind: params.buyerKind,
      installment,
      vatMode,
      company,
      dueDays: 30,
      ...(extras ?? {}),
    });
    try {
      const numberedPdf = await renderHtmlToPdf(numberedHtml, { font: "manrope", fullBleed: true });
      const uploaded = await uploadFormationPdf(service, {
        dossierId: issued.id,
        kind: `facture-${issued.number}`,
        buffer: numberedPdf,
      });
      if (uploaded.ok) {
        const row = await service
          .from("org_billing_documents")
          .select("e_invoice_export_stub")
          .eq("id", issued.id)
          .maybeSingle();
        const stub = invoiceStub(row.data);
        stub.pdf_bucket = uploaded.bucket;
        stub.pdf_path = uploaded.path;
        stub.file_url = uploaded.fileUrl;
        stub.buyer_kind = params.buyerKind;
        stub.installment_kind = installment.kind;
        await service.from("org_billing_documents").update({ e_invoice_export_stub: stub }).eq("id", issued.id);
      }
    } catch (err) {
      console.warn("[invoice] numbered html pdf:", err instanceof Error ? err.message : err);
    }
  }

  const now = new Date().toISOString();
  const fullyBilled = installment.remainingHtCents <= 0;
  if (fullyBilled) {
    const dossierPatch = await service
      .from("formation_dossiers")
      .update({
        invoice_validated_at: now,
        invoice_validated_by: params.actorUserId ?? null,
        updated_at: now,
      })
      .eq("id", params.dossierId);
    if (dossierPatch.error && /invoice_validated/i.test(dossierPatch.error.message)) {
      await service.from("formation_dossiers").update({ updated_at: now }).eq("id", params.dossierId);
    }
  }

  await service.from("formation_events").insert({
    dossier_id: params.dossierId,
    event_type: "invoice_issued",
    actor_user_id: params.actorUserId ?? null,
    payload: {
      billing_document_id: issued.id,
      number: issued.number,
      from: "quote",
      buyer_kind: params.buyerKind,
      installment_kind: installment.kind,
      amount_ht_cents: issued.amount_ht_cents,
    },
  });

  return issued;
}

export async function sendOrgInvoiceEmail(
  service: SupabaseClient,
  params: { orgId: string; invoiceId: string; actorUserId?: string | null },
): Promise<{ ok: true; to: string } | { ok: false; error: string; code: string }> {
  const row = await service
    .from("org_billing_documents")
    .select("id, number, org_id, amount_ttc_cents, formation_dossier_id, e_invoice_export_stub")
    .eq("id", params.invoiceId)
    .eq("org_id", params.orgId)
    .eq("doc_type", "invoice")
    .maybeSingle();
  if (row.error || !row.data) {
    return { ok: false, error: "Facture introuvable.", code: "not_found" };
  }
  const dossierId = row.data.formation_dossier_id ? String(row.data.formation_dossier_id) : null;
  if (!dossierId) {
    return { ok: false, error: "Facture sans dossier — envoi impossible.", code: "no_dossier" };
  }
  const { data: dossier } = await service
    .from("formation_dossiers")
    .select("contact_email, contact_name, course_title, organization_id")
    .eq("id", dossierId)
    .maybeSingle();
  const to = String(dossier?.contact_email || "").trim();
  if (!to) {
    return { ok: false, error: "Aucun e-mail contact sur le dossier.", code: "no_email" };
  }
  const staffPdf = await loadStaffInvoicePdf(service, {
    orgId: params.orgId,
    invoiceId: params.invoiceId,
  });
  const pdf = staffPdf?.buffer ?? null;
  if (!pdf) {
    return { ok: false, error: "PDF indisponible.", code: "no_pdf" };
  }
  const number = String(row.data.number || "");
  const greeting = dossier?.contact_name
    ? `Bonjour ${escapeEdgeEmailHtml(String(dossier.contact_name))},`
    : "Bonjour,";
  const html = buildEdgeEmailShell({
    title: `Facture ${number}`,
    preheader: `Facture ${number} — ${formatEuro(Number(row.data.amount_ttc_cents ?? 0))} TTC`,
    bodyHtml: `${edgeEmailParagraph(greeting)}${edgeEmailParagraph(
      `Voici la facture relative à la formation « ${escapeEdgeEmailHtml(String(dossier?.course_title || "Formation"))} ».`,
    )}${edgeEmailParagraph(`Montant TTC : ${formatEuro(Number(row.data.amount_ttc_cents ?? 0))}.`)}`,
    footerNote: "Facture émise. Pour une correction, un avoir sera établi.",
  });
  await sendOrgTrackedEmail({
    orgId: params.orgId,
    kind: "facture",
    db: service,
    actorUserId: params.actorUserId ?? null,
    meta: { dossier_id: dossierId, invoice_number: number },
    to,
    from: EDGE_COCKPIT_FROM,
    subject: `Facture ${number} — Byound`,
    html,
    attachments: [{ filename: `${number}.pdf`, content: pdf }],
    tags: { type: "formation-invoice", dossier_id: dossierId },
  });
  return { ok: true, to };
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

function asInstallmentKind(value: unknown): InstallmentKind {
  return value === "deposit" || value === "balance" || value === "full" ? value : "full";
}

export async function loadIssuedInvoiceHtml(
  service: SupabaseClient,
  params: { orgId: string; invoiceId: string },
): Promise<
  | { ok: true; html: string; number: string }
  | { ok: false; error: string; code: string }
> {
  const full = await service
    .from("org_billing_documents")
    .select(
      "id, number, org_id, issued_at, due_at, paid_at, amount_ht_cents, amount_tva_cents, amount_ttc_cents, formation_dossier_id, buyer_kind, installment_kind, e_invoice_export_stub",
    )
    .eq("id", params.invoiceId)
    .eq("org_id", params.orgId)
    .eq("doc_type", "invoice")
    .maybeSingle();
  const row =
    full.error && /buyer_kind|installment_kind|amount_tva_cents|formation_dossier_id|e_invoice/i.test(full.error.message)
      ? (
          await service
            .from("org_billing_documents")
            .select("id, number, org_id, issued_at, due_at, paid_at, amount_ht_cents, e_invoice_export_stub")
            .eq("id", params.invoiceId)
            .eq("org_id", params.orgId)
            .eq("doc_type", "invoice")
            .maybeSingle()
        ).data
      : full.data;
  if (!row) return { ok: false, error: "Facture introuvable.", code: "not_found" };

  const stub = invoiceStub(row);
  const dossierId = String(
    ("formation_dossier_id" in row && row.formation_dossier_id) || stub.formation_dossier_id || "",
  ).trim();
  if (!dossierId) {
    return { ok: false, error: "Facture sans dossier de formation.", code: "no_dossier" };
  }
  const ctx = await loadDossierDocContext(service, dossierId);
  if (!ctx) return { ok: false, error: "Impossible de charger la facture.", code: "context_missing" };

  const ht = Math.max(0, Number(row.amount_ht_cents ?? 0));
  const tva = Math.max(0, Number("amount_tva_cents" in row ? row.amount_tva_cents : stub.tva_cents ?? 0));
  const ttc = Math.max(ht, Number("amount_ttc_cents" in row ? row.amount_ttc_cents : ht + tva));
  const quoteHt = Math.max(ht, Number(ctx.dossier.amount_ht_cents ?? ht));
  const quoteTva = Math.max(tva, Number(ctx.dossier.amount_tva_cents ?? tva));
  const quoteTtc = Math.max(ttc, Number(ctx.dossier.amount_ttc_cents ?? quoteHt + quoteTva));
  const kind = asInstallmentKind(
    ("installment_kind" in row && row.installment_kind) || stub.installment_kind,
  );
  const installment: InvoiceInstallment = {
    kind,
    shareBps: quoteHt > 0 ? Math.round((ht / quoteHt) * 10_000) : 10_000,
    htCents: ht,
    tvaCents: tva,
    ttcCents: ttc,
    remainingHtCents: Math.max(0, quoteHt - ht),
    remainingTvaCents: Math.max(0, quoteTva - tva),
    remainingTtcCents: Math.max(0, quoteTtc - ttc),
    quoteHtCents: quoteHt,
    quoteTvaCents: quoteTva,
    quoteTtcCents: quoteTtc,
  };
  const buyerKindRaw = ("buyer_kind" in row && row.buyer_kind) || stub.buyer_kind;
  const buyerKind: BuyerKind = isBuyerKind(buyerKindRaw) ? buyerKindRaw : "professionnel";
  const vatMode = vatModeFromAmounts(ht, tva);
  const { data: ofRow } = await service.from("of_settings").select("*").limit(1).maybeSingle();
  const company = mergeOfSettingsIntoCompany(ofRow as Record<string, unknown> | null);
  const extras = await loadInvoiceSheetExtras(service, ctx, ofRow as Record<string, unknown> | null);
  const html = buildFactureHtmlDocument(ctx, {
    number: String(row.number || "Facture"),
    issuedAt: row.issued_at ? new Date(String(row.issued_at)) : new Date(),
    dueAt: row.due_at ? new Date(String(row.due_at)) : null,
    quoteNumber: stub.quote_number ? String(stub.quote_number) : null,
    buyerKind,
    installment,
    vatMode,
    company,
    paid: Boolean(row.paid_at),
    paidAt: row.paid_at ? new Date(String(row.paid_at)) : null,
    dueDays: 30,
    ...extras,
  });
  return { ok: true, html, number: String(row.number || "Facture") };
}

export async function loadStaffInvoicePdf(
  service: SupabaseClient,
  params: { orgId: string; invoiceId: string },
): Promise<{ buffer: Buffer; number: string } | null> {
  const sheet = await loadIssuedInvoiceHtml(service, params);
  if (sheet.ok) {
    try {
      const buffer = await renderHtmlToPdf(sheet.html, { font: "manrope", fullBleed: true });
      if (buffer.length) {
        try {
          const uploaded = await uploadFormationPdf(service, {
            dossierId: params.invoiceId,
            kind: `facture-${sheet.number}`,
            buffer,
          });
          if (uploaded.ok) {
            const row = await service
              .from("org_billing_documents")
              .select("e_invoice_export_stub")
              .eq("id", params.invoiceId)
              .maybeSingle();
            const stub = invoiceStub(row.data);
            stub.pdf_bucket = uploaded.bucket;
            stub.pdf_path = uploaded.path;
            stub.file_url = uploaded.fileUrl;
            await service
              .from("org_billing_documents")
              .update({ e_invoice_export_stub: stub })
              .eq("id", params.invoiceId);
          }
        } catch {
          /* téléchargement possible sans réécriture coffre */
        }
        return { buffer, number: sheet.number };
      }
    } catch (err) {
      console.warn("[invoice] html pdf:", err instanceof Error ? err.message : err);
    }
  }

  const full = await service
    .from("org_billing_documents")
    .select("number, e_invoice_export_stub")
    .eq("id", params.invoiceId)
    .eq("org_id", params.orgId)
    .eq("doc_type", "invoice")
    .maybeSingle();
  if (!full.data) return null;
  const stored = await downloadFormationPdf(service, invoicePdfRef(full.data));
  if (!stored?.length) return null;
  return { buffer: stored, number: String(full.data.number || params.invoiceId) };
}
