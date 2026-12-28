import { countAdmittedStock, personKey, type AdmissionRow } from "@/lib/business-plan/admissions";
import { monthKey } from "@/lib/business-plan/compute";
import type { BpActivity } from "@/lib/business-plan/types";
import type { getServiceRoleClient } from "@/lib/supabase/server";

type Db = NonNullable<ReturnType<typeof getServiceRoleClient>>;

const EXCLUDED_ORG_SLUGS = new Set(["jessicacontentin", "nevo"]);

export type BpRealized = {
  caByMonth: Record<string, Record<BpActivity, number> & { total: number }>;
  admissionsByMonth: Record<string, number>;
  admittedTotal: number;
  admittedNames: string[];
  invoiceCount: number;
  gaps: string[];
};

function emptyActivities(): Record<BpActivity, number> {
  return { business: 0, school: 0, licences: 0, care: 0 };
}

function mapSaleType(saleType: string | null, bpfFunder: string | null): BpActivity | null {
  if (bpfFunder && /opco/i.test(bpfFunder)) return "school";
  if (saleType === "plateforme") return "licences";
  if (saleType === "formation") return "business";
  return null;
}

export async function loadRealized(
  db: Db,
  range: { start: string; end: string; months: string[] },
): Promise<BpRealized> {
  const gaps: string[] = [];
  const caByMonth: BpRealized["caByMonth"] = {};
  for (const month of range.months) {
    caByMonth[month] = { ...emptyActivities(), total: 0 };
  }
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
    .select("org_id, doc_type, status, issued_at, amount_ht_cents, sale_type, bpf_funder_type")
    .eq("doc_type", "invoice")
    .in("status", ["issued", "paid", "overdue"])
    .gte("issued_at", range.start)
    .lte("issued_at", `${range.end}T23:59:59.999Z`);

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
      const month = monthKey(String(row.issued_at));
      if (!caByMonth[month]) continue;
      const euros = Number(row.amount_ht_cents ?? 0) / 100;
      caByMonth[month][activity] += euros;
      caByMonth[month].total += euros;
      invoiceCount += 1;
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
  uniqueGaps.push("Pas de date de démarrage contrat OPCO sur cfa_applications : l’échéancier 40/30/30 réalisé s’appuie sur les objectifs tant que apprenticeship_booklets n’est pas relié.");

  return { caByMonth, admissionsByMonth, admittedTotal, admittedNames, invoiceCount, gaps: uniqueGaps };
}
