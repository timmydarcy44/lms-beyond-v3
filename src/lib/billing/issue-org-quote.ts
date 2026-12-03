import type { SupabaseClient } from "@supabase/supabase-js";
import { amountsFromHt } from "@/lib/billing/amounts";
import { defaultBuyerKindForAccount } from "@/lib/billing/installments";
import { listQuotesForInvoice } from "@/lib/billing/quotes-to-invoice";
import { mergeOfSettingsIntoCompany } from "@/lib/company";
import { loadDossierDocContext } from "@/lib/formation-documents/context";
import { buildDevisHtmlDocument } from "@/lib/formation-documents/devis-html";
import { generateFormationDocuments } from "@/lib/formation-documents/generate";
import { buildFormationDocumentPdf } from "@/lib/formation-documents/pdf";
import { downloadFormationPdf } from "@/lib/formation-documents/storage";
import { resolveFormationPdfBuffer } from "@/lib/formation-documents/vault";

export type IssueOrgQuoteResult =
  | {
      ok: true;
      dossierId: string;
      quoteNumber: string | null;
      amountHtCents: number;
    }
  | { ok: false; error: string; code: string };

async function persistDossierAmounts(
  service: SupabaseClient,
  dossierId: string,
  amounts: { htCents: number; tvaCents: number; ttcCents: number },
) {
  await service
    .from("formation_dossiers")
    .update({
      amount_ht_cents: amounts.htCents,
      amount_tva_cents: amounts.tvaCents,
      amount_ttc_cents: amounts.ttcCents,
      updated_at: new Date().toISOString(),
    })
    .eq("id", dossierId);
}

async function ensureDossierAmounts(
  service: SupabaseClient,
  params: {
    orgId: string;
    dossier: {
      id: string;
      training_course_id?: string | null;
      amount_ht_cents?: number | null;
      amount_tva_cents?: number | null;
    };
  },
) {
  const { data: org } = await service
    .from("organizations")
    .select("name, siret")
    .eq("id", params.orgId)
    .maybeSingle();
  const particulier = defaultBuyerKindForAccount(org) === "particulier";
  const vatMode = particulier ? "standard_20" : "formation_261_4_4";

  let ht = Math.round(Number(params.dossier.amount_ht_cents ?? 0));
  if (ht <= 0 && params.dossier.training_course_id) {
    const { data: course } = await service
      .from("training_courses")
      .select("inter_price")
      .eq("id", params.dossier.training_course_id)
      .maybeSingle();
    const euros = Number((course as { inter_price?: number | null } | null)?.inter_price);
    if (Number.isFinite(euros) && euros > 0) ht = Math.round(euros * 100);
  }
  if (ht <= 0) return;

  const currentTva = Math.round(Number(params.dossier.amount_tva_cents ?? 0));
  if (!particulier && ht > 0 && currentTva === 0 && Math.round(Number(params.dossier.amount_ht_cents ?? 0)) > 0) {
    return;
  }
  const amounts = amountsFromHt(ht, vatMode);
  if (
    amounts.htCents === Math.round(Number(params.dossier.amount_ht_cents ?? 0)) &&
    amounts.tvaCents === currentTva
  ) {
    return;
  }
  await persistDossierAmounts(service, params.dossier.id, amounts);
}

async function allocateQuoteNumber(service: SupabaseClient): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `DEV-${year}-`;
  const { data } = await service
    .from("formation_documents")
    .select("quote_number")
    .like("quote_number", `${prefix}%`)
    .limit(200);
  let max = 0;
  for (const row of data ?? []) {
    const n = Number(String(row.quote_number ?? "").replace(prefix, ""));
    if (Number.isFinite(n)) max = Math.max(max, n);
  }
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

export async function issueOrgQuoteFromDossier(
  service: SupabaseClient,
  params: { orgId: string; dossierId: string; actorUserId?: string | null },
): Promise<IssueOrgQuoteResult> {
  const { data: dossier } = await service
    .from("formation_dossiers")
    .select("id, organization_id, training_course_id, course_title, amount_ht_cents, amount_tva_cents")
    .eq("id", params.dossierId)
    .eq("organization_id", params.orgId)
    .maybeSingle();
  if (!dossier) {
    return { ok: false, error: "Dossier introuvable sur ce compte.", code: "dossier_not_found" };
  }

  await ensureDossierAmounts(service, { orgId: params.orgId, dossier });

  const existing = (await listQuotesForInvoice(service, params.orgId)).find(
    (row) => row.dossierId === params.dossierId,
  );
  if (existing?.hasDevis) {
    return {
      ok: true,
      dossierId: params.dossierId,
      quoteNumber: existing.quoteNumber,
      amountHtCents: existing.amountHtCents,
    };
  }

  const generated = await generateFormationDocuments(service, {
    dossierId: params.dossierId,
    kinds: ["devis"],
    actorUserId: params.actorUserId ?? null,
  });
  if (generated.error) {
    return { ok: false, error: generated.error, code: "generate_failed" };
  }

  const { data: devisRow } = await service
    .from("formation_documents")
    .select("id, quote_number")
    .eq("dossier_id", params.dossierId)
    .eq("kind", "devis")
    .maybeSingle();
  let quoteNumber = devisRow?.quote_number ? String(devisRow.quote_number) : "";
  if (!quoteNumber) {
    quoteNumber = await allocateQuoteNumber(service);
    if (devisRow?.id) {
      await service
        .from("formation_documents")
        .update({ quote_number: quoteNumber })
        .eq("id", devisRow.id);
    }
  }

  const { data: refreshed } = await service
    .from("formation_dossiers")
    .select("amount_ht_cents, amount_tva_cents, amount_ttc_cents, course_title")
    .eq("id", params.dossierId)
    .maybeSingle();
  const ht = Math.round(Number(refreshed?.amount_ht_cents ?? 0));
  const tva = Math.round(Number(refreshed?.amount_tva_cents ?? 0));
  const ttc = Math.round(Number(refreshed?.amount_ttc_cents ?? ht + tva));

  const insertRow: Record<string, unknown> = {
    org_id: params.orgId,
    doc_type: "quote",
    number: quoteNumber,
    status: "issued",
    issued_at: new Date().toISOString(),
    amount_ht_cents: ht,
    amount_tva_cents: tva,
    amount_ttc_cents: ttc,
    sale_type: "formation",
    formation_dossier_id: params.dossierId,
  };
  const inserted = await service.from("org_billing_documents").insert(insertRow);
  if (inserted.error && /formation_dossier_id|amount_tva_cents/i.test(inserted.error.message)) {
    delete insertRow.formation_dossier_id;
    delete insertRow.amount_tva_cents;
    await service.from("org_billing_documents").insert(insertRow);
  }

  return {
    ok: true,
    dossierId: params.dossierId,
    quoteNumber,
    amountHtCents: ht,
  };
}

export async function previewQuoteFromDossier(
  service: SupabaseClient,
  params: { orgId: string; dossierId: string },
): Promise<{ ok: true; html: string; quoteNumber: string | null } | { ok: false; error: string; code: string }> {
  const { data: dossier } = await service
    .from("formation_dossiers")
    .select("id")
    .eq("id", params.dossierId)
    .eq("organization_id", params.orgId)
    .maybeSingle();
  if (!dossier) {
    return { ok: false, error: "Dossier introuvable sur ce compte.", code: "dossier_not_found" };
  }
  const ctx = await loadDossierDocContext(service, params.dossierId);
  if (!ctx) {
    return { ok: false, error: "Impossible de charger le devis.", code: "context_missing" };
  }
  const { data: ofRow } = await service.from("of_settings").select("*").limit(1).maybeSingle();
  const company = mergeOfSettingsIntoCompany(ofRow as Record<string, unknown> | null);
  try {
    const meta = buildDevisHtmlDocument(ctx, { company });
    return { ok: true, html: meta.html, quoteNumber: meta.quoteNumber };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Aperçu du devis impossible.",
      code: "preview_failed",
    };
  }
}

export async function loadStaffQuotePdf(
  service: SupabaseClient,
  params: { orgId: string; dossierId: string },
): Promise<{ buffer: Buffer; quoteNumber: string | null } | null> {
  const { data: dossier } = await service
    .from("formation_dossiers")
    .select("id")
    .eq("id", params.dossierId)
    .eq("organization_id", params.orgId)
    .maybeSingle();
  if (!dossier) return null;

  const docFull = await service
    .from("formation_documents")
    .select("quote_number, file_url, storage_bucket, storage_path")
    .eq("dossier_id", params.dossierId)
    .eq("kind", "devis")
    .maybeSingle();
  const doc =
    docFull.error && /storage_(bucket|path)|quote_number/i.test(docFull.error.message)
      ? (
          await service
            .from("formation_documents")
            .select("file_url")
            .eq("dossier_id", params.dossierId)
            .eq("kind", "devis")
            .maybeSingle()
        ).data
      : docFull.data;
  const stored = doc
    ? await downloadFormationPdf(service, {
        bucket: "storage_bucket" in doc && doc.storage_bucket ? String(doc.storage_bucket) : null,
        path: "storage_path" in doc && doc.storage_path ? String(doc.storage_path) : null,
        fileUrl: doc.file_url ? String(doc.file_url) : null,
      })
    : null;
  if (stored?.length) {
    return {
      buffer: stored,
      quoteNumber: doc && "quote_number" in doc && doc.quote_number ? String(doc.quote_number) : null,
    };
  }

  const ctx = await loadDossierDocContext(service, params.dossierId);
  if (!ctx) return null;
  const { buffer } = await resolveFormationPdfBuffer(service, {
    kind: "devis",
    ctx,
    buildFallback: () => buildFormationDocumentPdf({ ctx, kind: "devis" }),
  });
  if (!buffer?.length) return null;
  return {
    buffer,
    quoteNumber: doc && "quote_number" in doc && doc.quote_number ? String(doc.quote_number) : null,
  };
}
