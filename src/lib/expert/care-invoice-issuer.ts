import type { SupabaseClient } from "@supabase/supabase-js";
import { isByoundCarePraticienEmail } from "@/lib/care/praticien-emails";
import { parseRegistrationMeta } from "@/lib/expert/expert-registration-meta";
import { formatCareSiret, type CareInvoicePdfInput } from "@/lib/expert/care-invoice";
import { JESSICA_INVOICE_ISSUER } from "@/lib/jessica-contentin/jessica-invoice-shared";

export type CareInvoiceIssuer = {
  expertName: string;
  expertHeadline: string | null;
  expertEmail: string | null;
  legalName: string | null;
  siret: string | null;
  taxIdKind: "siret" | "siren";
  legalAddress: string | null;
  legalPhone: string | null;
  legalEmail: string | null;
  vatLiable: boolean;
};

export function formatCareTaxId(raw: string | null | undefined, kind: "siret" | "siren" = "siret") {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (kind === "siren" || digits.length === 9) {
    if (digits.length === 9) return digits.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3");
  }
  return formatCareSiret(raw);
}

export function taxIdLabel(kind: "siret" | "siren") {
  return kind === "siren" ? "SIREN" : "SIRET";
}

export function resolveCareInvoiceIssuer(expert: {
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  headline?: string | null;
  references?: unknown;
}): CareInvoiceIssuer {
  const meta = parseRegistrationMeta(expert.references);
  const first = String(expert.first_name ?? "").trim();
  const last = String(expert.last_name ?? "").trim();
  const expertName = [first, last].filter(Boolean).join(" ").trim();
  const email = String(expert.email ?? "").trim() || null;
  const jessica = isByoundCarePraticienEmail(email);
  const jessicaAddress = `${JESSICA_INVOICE_ISSUER.address1}\n${JESSICA_INVOICE_ISSUER.address2}`;

  const legalName = meta?.legal_name || (jessica ? JESSICA_INVOICE_ISSUER.legalName : null) || expertName || null;
  const siret = meta?.siret || (jessica ? JESSICA_INVOICE_ISSUER.siren : null);
  const taxIdKind: "siret" | "siren" = jessica && !meta?.siret ? "siren" : String(siret ?? "").replace(/\D/g, "").length === 9 ? "siren" : "siret";

  return {
    expertName: expertName || legalName || "Praticien",
    expertHeadline: String(expert.headline ?? "").trim() || (jessica ? JESSICA_INVOICE_ISSUER.title : null),
    expertEmail: email,
    legalName,
    siret,
    taxIdKind,
    legalAddress: meta?.legal_address || (jessica ? jessicaAddress : null),
    legalPhone: meta?.legal_phone || (jessica ? JESSICA_INVOICE_ISSUER.phone : null),
    legalEmail: meta?.legal_email || (jessica ? JESSICA_INVOICE_ISSUER.email : null) || email,
    vatLiable: meta?.vat_liable === true,
  };
}

/** Numéro d’une série propre au praticien : 1, 2, 3… Les anciens préfixes BYC / RDV ne comptent pas. */
export function parseCareInvoiceSeq(raw: string | null | undefined) {
  const value = String(raw ?? "").trim();
  if (!/^\d+$/.test(value)) return null;
  const seq = Number(value);
  return Number.isFinite(seq) && seq > 0 ? seq : null;
}

export function nextSeqFromNumbers(numbers: Array<string | null | undefined>) {
  const seqs = numbers.map(parseCareInvoiceSeq).filter((value): value is number => value != null);
  return (seqs.length ? Math.max(...seqs) : 0) + 1;
}

export function issuerToPdfFields(issuer: CareInvoiceIssuer): Pick<
  CareInvoicePdfInput,
  | "expertName"
  | "expertHeadline"
  | "expertEmail"
  | "legalName"
  | "siret"
  | "taxIdKind"
  | "legalAddress"
  | "legalPhone"
  | "legalEmail"
  | "vatLiable"
> {
  return {
    expertName: issuer.expertName,
    expertHeadline: issuer.expertHeadline,
    expertEmail: issuer.expertEmail,
    legalName: issuer.legalName,
    siret: issuer.siret,
    taxIdKind: issuer.taxIdKind,
    legalAddress: issuer.legalAddress,
    legalPhone: issuer.legalPhone,
    legalEmail: issuer.legalEmail,
    vatLiable: issuer.vatLiable,
  };
}

export async function loadCareInvoiceIssuer(db: SupabaseClient, expertId: string): Promise<CareInvoiceIssuer> {
  const { data } = await db
    .from("experts")
    .select("first_name, last_name, email, headline, references")
    .eq("id", expertId)
    .maybeSingle();
  return resolveCareInvoiceIssuer(data ?? {});
}

export async function nextCareInvoiceNumber(db: SupabaseClient, expertId: string) {
  const query = await db.from("expert_care_invoices").select("number").eq("expert_id", expertId);
  return String(nextSeqFromNumbers((query.data ?? []).map((row) => row.number)));
}
