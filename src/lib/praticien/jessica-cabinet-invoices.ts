import type { SupabaseClient } from "@supabase/supabase-js";
import { parisWallToUtc } from "@/lib/care/available-slots";
import { isByoundCarePraticienEmail } from "@/lib/care/praticien-emails";
import type { DashboardInvoice } from "@/lib/praticien/dashboard-home";

const PAGE = 1000;

export type JessicaCabinetInvoiceRow = {
  id: string;
  amount_cents: number;
  designation?: string | null;
  client_label?: string | null;
  invoice_date: string;
  created_at?: string | null;
};

export function jessicaInvoiceIssuedAt(invoiceDate: string, createdAt?: string | null) {
  const ymd = String(invoiceDate ?? "").slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return parisWallToUtc(ymd, "12:00").toISOString();
  return String(createdAt || new Date().toISOString());
}

export function mapJessicaInvoiceToDashboard(row: JessicaCabinetInvoiceRow): DashboardInvoice {
  const issued = jessicaInvoiceIssuedAt(row.invoice_date, row.created_at);
  return {
    id: `jessica:${row.id}`,
    amountCents: Number(row.amount_cents) || 0,
    status: "paid",
    sentAt: issued,
    createdAt: String(row.created_at ?? issued),
  };
}

export async function fetchJessicaCabinetInvoices(db: SupabaseClient): Promise<JessicaCabinetInvoiceRow[]> {
  const rows: JessicaCabinetInvoiceRow[] = [];
  for (let from = 0; from < 20_000; from += PAGE) {
    const query = await db
      .from("jessica_invoices")
      .select("id,amount_cents,designation,client_label,invoice_date,created_at")
      .order("invoice_date", { ascending: false })
      .range(from, from + PAGE - 1);
    if (query.error) break;
    const batch = (query.data ?? []) as JessicaCabinetInvoiceRow[];
    rows.push(...batch);
    if (batch.length < PAGE) break;
  }
  return rows;
}

export async function loadJessicaDashboardInvoices(
  db: SupabaseClient,
  email: string | null | undefined,
): Promise<DashboardInvoice[]> {
  if (!isByoundCarePraticienEmail(email)) return [];
  const rows = await fetchJessicaCabinetInvoices(db);
  return rows.map(mapJessicaInvoiceToDashboard);
}
