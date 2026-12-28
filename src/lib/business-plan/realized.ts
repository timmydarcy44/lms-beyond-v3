import { countAdmittedStock, personKey, type AdmissionRow } from "@/lib/business-plan/admissions";
import { monthKey } from "@/lib/business-plan/compute";
import type { BpActivity } from "@/lib/business-plan/types";
import type { getServiceRoleClient } from "@/lib/supabase/server";

type Db = NonNullable<ReturnType<typeof getServiceRoleClient>>;

const EXCLUDED_ORG_SLUGS = new Set(["jessicacontentin", "nevo"]);

export type BpActivityMonth = Record<BpActivity, number> & { total: number };

export type BpRealized = {
  caByMonth: Record<string, BpActivityMonth>;
  conventionByMonth: Record<string, BpActivityMonth>;
  invoicedByMonth: Record<string, BpActivityMonth>;
  collectedByMonth: Record<string, BpActivityMonth>;
  admissionsByMonth: Record<string, number>;
  admittedTotal: number;
  admittedNames: string[];
  invoiceCount: number;
  conventionCount: number;
  gaps: string[];
};

function emptyActivities(): BpActivityMonth {
  return { business: 0, school: 0, licences: 0, care: 0, total: 0 };
}

function emptySeries(months: string[]) {
  const series: Record<string, BpActivityMonth> = {};
  for (const month of months) series[month] = emptyActivities();
  return series;
}

function addAmount(series: Record<string, BpActivityMonth>, month: string, activity: BpActivity, euros: number) {
  if (!series[month] || !Number.isFinite(euros) || euros === 0) return;
  series[month][activity] += euros;
  series[month].total += euros;
}

function mapSaleType(saleType: string | null, bpfFunder: string | null): BpActivity | null {
  if (saleType === "plateforme") return "licences";
  if (saleType === "formation") return "business";
  if (bpfFunder && /opco/i.test(bpfFunder)) return "school";
  return null;
}

function dossierActivity(fundingType: string | null, bpfFunder: string | null): BpActivity {
  const blob = `${fundingType ?? ""} ${bpfFunder ?? ""}`.toLowerCase();
  if (blob.includes("cfa") || blob.includes("apprentissage")) return "school";
  return "business";
}

export async function loadRealized(
  db: Db,
  range: { start: string; end: string; months: string[] },
): Promise<BpRealized> {
  const gaps: string[] = [];
  const invoicedByMonth = emptySeries(range.months);
  const collectedByMonth = emptySeries(range.months);
  const conventionByMonth = emptySeries(range.months);
  let admissionsByMonth: Record<string, number> = {};

  const orgs = await db.from("organizations").select("id, slug, kind");
  const excludedIds = new Set(
    (orgs.data ?? [])
      .filter((row) => {
        const slug = String(row.slug ?? "").toLowerCase();
        return EXCLUDED_ORG_SLUGS.has(slug) || slug.includes("nevo") || slug.includes("jessica");
      })
      .map((row) => String(row.id)),
  );

  const invoices = await db
    .from("org_billing_documents")
    .select("org_id, doc_type, status, issued_at, paid_at, amount_ht_cents, sale_type, bpf_funder_type")
    .eq("doc_type", "invoice")
    .in("status", ["issued", "paid", "overdue"]);

  let invoiceCount = 0;
  if (invoices.error) {
    gaps.push("Lecture org_billing_documents impossible pour le réalisé.");
  } else {
    for (const row of invoices.data ?? []) {
      if (excludedIds.has(String(row.org_id))) continue;
      const activity = mapSaleType(row.sale_type ? String(row.sale_type) : null, row.bpf_funder_type ? String(row.bpf_funder_type) : null);
      if (!activity) {
        gaps.push("sale_type hors Business / School / Licences (open_badges, tests) ignoré.");
        continue;
      }
      const euros = Number(row.amount_ht_cents ?? 0) / 100;
      const issuedMonth = monthKey(String(row.issued_at || ""));
      if (String(row.issued_at || "").slice(0, 10) >= range.start && String(row.issued_at || "").slice(0, 10) <= range.end) {
        addAmount(invoicedByMonth, issuedMonth, activity, euros);
        invoiceCount += 1;
      }
      const paidAt = row.paid_at ? String(row.paid_at) : row.status === "paid" ? String(row.issued_at || "") : "";
      if (paidAt && paidAt.slice(0, 10) >= range.start && paidAt.slice(0, 10) <= range.end) {
        addAmount(collectedByMonth, monthKey(paidAt), activity, euros);
      }
    }
  }

  let conventionCount = 0;
  const docs = await db
    .from("formation_documents")
    .select("dossier_id, kind, signed_at, status")
    .eq("kind", "convention")
    .not("signed_at", "is", null);
  if (docs.error) {
    gaps.push("Lecture des conventions signées (formation_documents) impossible.");
  } else {
    const dossierIds = [...new Set((docs.data ?? []).map((row) => String(row.dossier_id)).filter(Boolean))];
    if (dossierIds.length) {
      const dossiers = await db
        .from("formation_dossiers")
        .select("id, organization_id, amount_ht_cents, bpf_funder_type, funding_type")
        .in("id", dossierIds);
      const byId = new Map((dossiers.data ?? []).map((row) => [String(row.id), row]));
      for (const doc of docs.data ?? []) {
        const dossier = byId.get(String(doc.dossier_id));
        if (!dossier || excludedIds.has(String(dossier.organization_id))) continue;
        const signed = String(doc.signed_at || "");
        if (!signed || signed.slice(0, 10) < range.start || signed.slice(0, 10) > range.end) continue;
        const activity = dossierActivity(
          dossier.funding_type ? String(dossier.funding_type) : null,
          dossier.bpf_funder_type ? String(dossier.bpf_funder_type) : null,
        );
        addAmount(conventionByMonth, monthKey(signed), activity, Number(dossier.amount_ht_cents ?? 0) / 100);
        conventionCount += 1;
      }
    }
  }

  const apps = await db
    .from("cfa_applications")
    .select("status, admitted_at, updated_at, created_at, first_name, last_name, email")
    .in("status", ["admitted", "contract", "administrative"]);
  let admittedTotal = 0;
  let admittedNames: string[] = [];
  if (apps.error) {
    gaps.push("Lecture cfa_applications (admis) impossible.");
  } else {
    const extra: AdmissionRow[] = [];
    const known = new Set((apps.data ?? []).map((row) => personKey(row)).filter(Boolean));
    const addProfile = (profile: { first_name?: string | null; last_name?: string | null; email?: string | null }) => {
      const key = personKey(profile);
      if (!key || known.has(key)) return;
      known.add(key);
      extra.push({
        status: "admitted",
        first_name: profile.first_name,
        last_name: profile.last_name,
        email: profile.email,
        created_at: null,
      });
    };
    const roles = await db.from("user_roles").select("user_id, role").eq("role", "apprenant");
    if (!roles.error && (roles.data ?? []).length) {
      const ids = [...new Set((roles.data ?? []).map((row) => String(row.user_id)).filter(Boolean))];
      if (ids.length) {
        const profiles = await db.from("profiles").select("id, first_name, last_name, email").in("id", ids);
        for (const profile of profiles.data ?? []) addProfile(profile);
      }
    }
    const byRole = await db.from("profiles").select("id, first_name, last_name, email, role").eq("role", "apprenant");
    if (!byRole.error) {
      for (const profile of byRole.data ?? []) addProfile(profile);
    }
    const counted = countAdmittedStock([...(apps.data ?? []), ...extra], range);
    admittedTotal = counted.admittedTotal;
    admittedNames = counted.admittedNames;
    Object.assign(admissionsByMonth, counted.admissionsByMonth);
  }

  const uniqueGaps = [...new Set(gaps)];
  uniqueGaps.push("Pas de factures Byound Care dédiées (hors jessica_invoices / expert_care_invoices).");
  uniqueGaps.push("Convention signée ≠ facture : l’OPCO peut mettre jusqu’à 90 jours à payer, sauf PDC entreprise.");

  return {
    caByMonth: invoicedByMonth,
    conventionByMonth,
    invoicedByMonth,
    collectedByMonth,
    admissionsByMonth,
    admittedTotal,
    admittedNames,
    invoiceCount,
    conventionCount,
    gaps: uniqueGaps,
  };
}
