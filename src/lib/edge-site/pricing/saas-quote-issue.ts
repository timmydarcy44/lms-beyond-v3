import type { SupabaseClient } from "@supabase/supabase-js";
import {
  appendSaasQuoteNumber,
  buildSaasQuoteHtml,
  nextSaasQuoteNumber,
  parseIssuedSaasQuoteNumber,
  renderSaasQuotePdf,
  type SaasQuoteClient,
} from "@/lib/edge-site/pricing/saas-quote-html";
import {
  SAAS_QUOTE_SOURCE,
  encodeQuoteNotes,
  parseQuoteSnapshotFromNotes,
  parseSaasClientExtras,
  parseSaasPriceOverrides,
  parseQuoteInputFromUnknown,
  quotedProductsFromSnapshot,
  snapshotFromInput,
  type SaasQuoteSnapshot,
} from "@/lib/edge-site/pricing/quote-request";

export type IssuedSaasQuote = {
  dealId: string;
  quoteNumber: string;
  filename: string;
  pdf: Buffer;
  html: string;
  snapshot: SaasQuoteSnapshot;
  company: string;
  contact: string;
  email: string;
};

export type SaasQuoteDraftBody = {
  input?: unknown;
  overrides?: unknown;
  client?: unknown;
};

type LoadedDeal = {
  id: string;
  notes: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  siret: string;
  siren: string;
};

function text(value: unknown): string {
  return String(value ?? "").trim();
}

function splitName(full: string): { first: string; last: string } {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  return { first: parts[0] ?? "", last: parts.slice(1).join(" ") };
}

export async function allocateSaasQuoteNumber(
  service: SupabaseClient,
  notes: string,
  now = new Date(),
): Promise<string> {
  const existing = parseIssuedSaasQuoteNumber(notes);
  if (existing) return existing;
  const year = now.getFullYear();
  const { data } = await service
    .from("crm_pipeline_deals")
    .select("notes")
    .eq("source", SAAS_QUOTE_SOURCE)
    .limit(2000);
  const numbers: string[] = [];
  for (const row of data ?? []) {
    const found = String(row.notes ?? "").match(/DEV-SAAS-\d{4}-\d{4}/g) ?? [];
    numbers.push(...found);
  }
  return nextSaasQuoteNumber(numbers, year);
}

export async function loadSaasQuoteDeal(
  service: SupabaseClient,
  dealId: string,
): Promise<{ ok: true; deal: LoadedDeal; snapshot: SaasQuoteSnapshot } | { ok: false; status: number; error: string }> {
  let { data: deal, error } = await service
    .from("crm_pipeline_deals")
    .select(
      "id, company_name, contact_first_name, contact_last_name, email, phone, notes, siret, siren",
    )
    .eq("id", dealId)
    .maybeSingle();
  if (error && /siret|siren|schema cache|column/i.test(error.message)) {
    const fallback = await service
      .from("crm_pipeline_deals")
      .select("id, company_name, contact_first_name, contact_last_name, email, phone, notes")
      .eq("id", dealId)
      .maybeSingle();
    deal = fallback.data;
    error = fallback.error;
  }
  if (error || !deal?.id) return { ok: false, status: 404, error: "Demande introuvable." };

  const snapshot = parseQuoteSnapshotFromNotes(deal.notes ? String(deal.notes) : "");
  if (!snapshot) {
    return { ok: false, status: 400, error: "Configuration tarifaire absente sur cette fiche." };
  }

  const companyName = text(deal.company_name) || "Entreprise";
  const contactName =
    [deal.contact_first_name, deal.contact_last_name].filter(Boolean).join(" ").trim() || companyName;
  return {
    ok: true,
    snapshot,
    deal: {
      id: String(deal.id),
      notes: String(deal.notes ?? ""),
      companyName,
      contactName,
      email: text(deal.email),
      phone: text(deal.phone),
      siret: text((deal as { siret?: string }).siret),
      siren: text((deal as { siren?: string }).siren),
    },
  };
}

export function snapshotFromDraft(
  current: SaasQuoteSnapshot,
  body: SaasQuoteDraftBody | null | undefined,
): SaasQuoteSnapshot {
  const input = parseQuoteInputFromUnknown(body?.input) ?? current.input;
  const overrides =
    body && "overrides" in (body as object)
      ? parseSaasPriceOverrides(body.overrides)
      : current.overrides;
  const fromBody = parseSaasClientExtras(body?.client);
  const client = fromBody ?? current.client;
  return snapshotFromInput(input, { overrides, client });
}

export function clientFromDeal(
  deal: LoadedDeal,
  snapshot: SaasQuoteSnapshot,
  body?: SaasQuoteDraftBody | null,
): SaasQuoteClient & { phone: string } {
  const extras = parseSaasClientExtras(body?.client) ?? snapshot.client;
  const rawClient = body?.client && typeof body.client === "object" ? (body.client as Record<string, unknown>) : {};
  const companyName = text(rawClient.companyName) || deal.companyName;
  const contactName = text(rawClient.contactName) || deal.contactName;
  const email = text(rawClient.email) || deal.email;
  const phone = text(rawClient.phone) || deal.phone;
  return {
    companyName,
    contactName,
    email,
    phone,
    addressLines: extras?.addressLines,
    siren: extras?.siren || deal.siren || null,
    siret: extras?.siret || deal.siret || null,
  };
}

export async function saveSaasQuoteDraft(
  service: SupabaseClient,
  loaded: { deal: LoadedDeal; snapshot: SaasQuoteSnapshot },
  snapshot: SaasQuoteSnapshot,
  client: SaasQuoteClient & { phone?: string },
  persistNumber: boolean,
  now = new Date(),
): Promise<string> {
  const quoteNumber = persistNumber
    ? await allocateSaasQuoteNumber(service, loaded.deal.notes, now)
    : parseIssuedSaasQuoteNumber(loaded.deal.notes) ?? "";
  const stored: SaasQuoteSnapshot = {
    ...snapshot,
    client: {
      addressLines: client.addressLines,
      siren: client.siren ?? null,
      siret: client.siret ?? null,
    },
  };
  let notes = encodeQuoteNotes(stored, {
    companyName: client.companyName,
    contactName: client.contactName,
    email: client.email ?? "",
    phone: client.phone ?? loaded.deal.phone,
  });
  if (quoteNumber) notes = appendSaasQuoteNumber(notes, quoteNumber);

  const names = splitName(client.contactName);
  const patch: Record<string, unknown> = {
    company_name: client.companyName,
    contact_first_name: names.first,
    contact_last_name: names.last || null,
    email: client.email || null,
    phone: client.phone || loaded.deal.phone || null,
    notes,
    amount_cents: snapshot.quote.yearlyCents,
    quoted_products: quotedProductsFromSnapshot(snapshot),
  };
  if (client.siret) patch.siret = client.siret;
  if (client.siren) patch.siren = client.siren;

  let updated = await service.from("crm_pipeline_deals").update(patch).eq("id", loaded.deal.id);
  if (updated.error && /quoted_products|siret|siren|schema cache|column/i.test(updated.error.message)) {
    const fallback = { ...patch };
    delete fallback.quoted_products;
    if (/siret/i.test(updated.error.message)) delete fallback.siret;
    if (/siren/i.test(updated.error.message)) delete fallback.siren;
    updated = await service.from("crm_pipeline_deals").update(fallback).eq("id", loaded.deal.id);
  }
  if (updated.error) console.warn("[saas-quote-draft]", updated.error.message);
  return quoteNumber;
}

export async function renderSaasQuoteForDeal(
  service: SupabaseClient,
  dealId: string,
  opts?: { body?: SaasQuoteDraftBody | null; persistNumber?: boolean; pdf?: boolean; now?: Date },
): Promise<{ ok: true; quote: IssuedSaasQuote } | { ok: false; status: number; error: string }> {
  const loaded = await loadSaasQuoteDeal(service, dealId);
  if (!loaded.ok) return loaded;
  const now = opts?.now ?? new Date();
  const snapshot = snapshotFromDraft(loaded.snapshot, opts?.body);
  const client = clientFromDeal(loaded.deal, snapshot, opts?.body);
  const quoteNumber =
    (opts?.persistNumber
      ? await allocateSaasQuoteNumber(service, loaded.deal.notes, now)
      : parseIssuedSaasQuoteNumber(loaded.deal.notes)) || "Brouillon";

  const doc = { quoteNumber, issuedAt: now, snapshot, client };
  const html = buildSaasQuoteHtml(doc);
  const pdf = opts?.pdf === false ? Buffer.from([]) : await renderSaasQuotePdf(doc);

  return {
    ok: true,
    quote: {
      dealId: loaded.deal.id,
      quoteNumber,
      filename: `${quoteNumber}.pdf`,
      pdf,
      html,
      snapshot,
      company: client.companyName,
      contact: client.contactName,
      email: (client.email ?? "").toLowerCase(),
    },
  };
}

export async function issueSaasQuotePdf(
  service: SupabaseClient,
  dealId: string,
  now = new Date(),
  body?: SaasQuoteDraftBody | null,
): Promise<{ ok: true; quote: IssuedSaasQuote } | { ok: false; status: number; error: string }> {
  const loaded = await loadSaasQuoteDeal(service, dealId);
  if (!loaded.ok) return loaded;
  const snapshot = snapshotFromDraft(loaded.snapshot, body);
  const client = clientFromDeal(loaded.deal, snapshot, body);
  await saveSaasQuoteDraft(service, loaded, snapshot, client, true, now);
  return renderSaasQuoteForDeal(service, dealId, { body, persistNumber: true, pdf: true, now });
}
