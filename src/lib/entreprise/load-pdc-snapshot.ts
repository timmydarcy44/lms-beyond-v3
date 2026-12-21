import { invoiceStub } from "@/lib/billing/issue-org-invoice";
import {
  classifyFormationFunding,
  computePdcLedger,
  type PdcFunding,
  type PdcLine,
  type PdcSnapshot,
} from "@/lib/entreprise/pdc";
import { getServiceRoleClient } from "@/lib/supabase/server";

export type { PdcSnapshot, PdcLine };

function invoiceYear(issuedAt: string | null): number | null {
  if (!issuedAt) return null;
  const date = new Date(issuedAt);
  if (Number.isNaN(date.getTime())) return null;
  return date.getFullYear();
}

export async function loadPdcSnapshot(
  orgId: string,
  year: number,
): Promise<{ snapshot: PdcSnapshot; error?: string }> {
  const service = getServiceRoleClient();
  if (!service) {
    return {
      snapshot: {
        year,
        budgetCents: 0,
        remainingCents: 0,
        pdcSpentCents: 0,
        opcoCents: 0,
        lines: [],
      },
      error: "Service indisponible",
    };
  }

  const [budgetRes, externalRes, invoicesFull] = await Promise.all([
    service
      .from("organization_pdc_budgets")
      .select("amount_cents")
      .eq("organization_id", orgId)
      .eq("year", year)
      .maybeSingle(),
    service
      .from("organization_pdc_external_actions")
      .select("id, title, amount_cents, funding, participants, created_at")
      .eq("organization_id", orgId)
      .eq("year", year)
      .order("created_at", { ascending: false }),
    service
      .from("org_billing_documents")
      .select(
        "id, number, issued_at, amount_ht_cents, sale_type, status, formation_dossier_id, e_invoice_export_stub",
      )
      .eq("org_id", orgId)
      .eq("doc_type", "invoice")
      .order("issued_at", { ascending: false })
      .limit(200),
  ]);

  const migrationMissing =
    (budgetRes.error && /organization_pdc_budgets|schema cache/i.test(budgetRes.error.message)) ||
    (externalRes.error && /organization_pdc_external_actions|schema cache/i.test(externalRes.error.message));
  if (migrationMissing) {
    return {
      snapshot: {
        year,
        budgetCents: 0,
        remainingCents: 0,
        pdcSpentCents: 0,
        opcoCents: 0,
        lines: [],
      },
      error: "Pilotage indisponible (migration PDC à appliquer).",
    };
  }

  const budgetRow = budgetRes.data;
  const externalRows = externalRes.data;
  const invoices =
    invoicesFull.error && /formation_dossier_id/i.test(invoicesFull.error.message)
      ? await service
          .from("org_billing_documents")
          .select("id, number, issued_at, amount_ht_cents, sale_type, status, e_invoice_export_stub")
          .eq("org_id", orgId)
          .eq("doc_type", "invoice")
          .order("issued_at", { ascending: false })
          .limit(200)
      : invoicesFull;

  const invoiceRows = invoices.error ? [] : (invoices.data ?? []);
  const dossierIds = [
    ...new Set(
      invoiceRows
        .map((row) => {
          const stub = invoiceStub(row);
          return String(
            (row as { formation_dossier_id?: string | null }).formation_dossier_id ||
              stub.formation_dossier_id ||
              "",
          ).trim();
        })
        .filter(Boolean),
    ),
  ];

  const dossiers = dossierIds.length
    ? await service
        .from("formation_dossiers")
        .select("id, course_title, funding_type")
        .eq("organization_id", orgId)
        .in("id", dossierIds)
    : { data: [] as Array<{ id: string; course_title?: string | null; funding_type?: string | null }> };

  const dossierById = new Map(
    (dossiers.data ?? []).map((row) => [String(row.id), row]),
  );

  const lines: PdcLine[] = [];

  for (const row of invoiceRows) {
    const status = String(row.status ?? "").toLowerCase();
    if (["draft", "cancelled", "canceled", "void"].includes(status)) continue;
    const saleType = String(row.sale_type ?? "formation").toLowerCase();
    if (saleType && saleType !== "formation") continue;
    const issuedAt = row.issued_at ? String(row.issued_at) : null;
    const y = invoiceYear(issuedAt);
    if (y != null && y !== year) continue;
    const stub = invoiceStub(row);
    const dossierId = String(
      (row as { formation_dossier_id?: string | null }).formation_dossier_id ||
        stub.formation_dossier_id ||
        "",
    ).trim();
    const dossier = dossierId ? dossierById.get(dossierId) : undefined;
    const title =
      String(stub.object_label ?? "").trim() ||
      String(dossier?.course_title ?? "").trim() ||
      String(row.number ?? "Facture Byound");
    const funding = classifyFormationFunding(String(dossier?.funding_type ?? stub.funding_type ?? ""));
    lines.push({
      id: `byound-${row.id}`,
      title,
      amountCents: Number(row.amount_ht_cents) || 0,
      funding,
      source: "byound",
      issuedAt,
      participants: [],
    });
  }

  for (const row of externalRows ?? []) {
    const participants = Array.isArray(row.participants)
      ? (row.participants as Array<{ id?: string; name?: string }>)
          .map((item) => ({
            id: String(item.id ?? ""),
            name: String(item.name ?? "").trim(),
          }))
          .filter((item) => item.name)
      : [];
    const funding = String(row.funding ?? "pdc") === "opco" ? "opco" : "pdc";
    lines.push({
      id: String(row.id),
      title: String(row.title ?? "").trim() || "Formation externe",
      amountCents: Number(row.amount_cents) || 0,
      funding: funding as PdcFunding,
      source: "external",
      issuedAt: row.created_at ? String(row.created_at) : null,
      participants,
    });
  }

  const budgetCents = Number(budgetRow?.amount_cents) || 0;
  const ledger = computePdcLedger({
    budgetCents,
    lines: lines.map((line) => ({ amountCents: line.amountCents, funding: line.funding })),
  });

  return {
    snapshot: {
      year,
      ...ledger,
      lines,
    },
  };
}
