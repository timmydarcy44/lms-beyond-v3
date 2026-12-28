import { monthKey } from "@/lib/business-plan/compute";

export const ADMITTED_STATUSES = new Set(["admitted", "contract", "administrative"]);

export type AdmissionRow = {
  status?: string | null;
  admitted_at?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
};

export function personKey(row: { email?: string | null; first_name?: string | null; last_name?: string | null }) {
  const email = String(row.email ?? "").trim().toLowerCase();
  if (email) return `email:${email}`;
  const name = [row.first_name, row.last_name].filter(Boolean).join(" ").trim().toLowerCase();
  return name ? `name:${name}` : "";
}

export function personLabel(row: { first_name?: string | null; last_name?: string | null; email?: string | null }) {
  const name = [row.first_name, row.last_name].filter(Boolean).join(" ").trim();
  return name || String(row.email ?? "").trim();
}

/** Stock d’apprenants admis, indépendant de l’exercice (l’objectif 50 est un plafond, pas une fenêtre). */
export function countAdmittedStock(
  rows: AdmissionRow[],
  range: { start: string; end: string; months: string[] },
) {
  const seen = new Set<string>();
  const names: string[] = [];
  const admissionsByMonth: Record<string, number> = {};
  for (const month of range.months) admissionsByMonth[month] = 0;

  for (const row of rows) {
    if (!ADMITTED_STATUSES.has(String(row.status ?? ""))) continue;
    const key = personKey(row) || `row:${names.length}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const label = personLabel(row);
    if (label) names.push(label);
    const when = String(row.admitted_at || row.updated_at || row.created_at || "");
    if (!when) continue;
    const month = monthKey(when);
    if (range.months.includes(month)) admissionsByMonth[month] += 1;
  }

  return { admittedTotal: seen.size, admittedNames: names, admissionsByMonth };
}
