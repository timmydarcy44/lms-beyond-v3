import { NextRequest, NextResponse } from "next/server";
import { resolveEntrepriseAssistantAccess } from "@/lib/entreprise/assistant-access";
import { loadOrgBillingHub } from "@/lib/entreprise/list-org-billing-hub";
import { csvEscape, formatHt } from "@/lib/entreprise/org-billing-model";
import { verifyOrgDocQuery } from "@/lib/entreprise/org-doc-signed-url";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const signed = verifyOrgDocQuery(request.nextUrl.searchParams, {
    orgId: access.organizationId,
    kind: "csv",
    id: "invoices",
  });
  if (request.nextUrl.searchParams.has("t") && request.nextUrl.searchParams.has("s") && !signed.ok) {
    if (signed.error === "mismatch") {
      return NextResponse.json({ error: "Document introuvable" }, { status: 404 });
    }
  }

  const hub = await loadOrgBillingHub(service, access.organizationId);
  const invoices = hub.timeline.filter((row) => row.kind === "invoice");
  const header = ["numero", "date", "formation", "ht", "tva", "ttc", "statut", "echeance"];
  const lines = [header.join(";")];
  const { data } = await service
    .from("org_billing_documents")
    .select("id, number, issued_at, due_at, due_date, payment_status, status, amount_ht_cents, amount_tva_cents, amount_ttc_cents, formation_dossier_id")
    .eq("org_id", access.organizationId)
    .eq("doc_type", "invoice")
    .order("issued_at", { ascending: false });

  const titleById = new Map(invoices.map((row) => [row.id.replace(/^invoice-/, ""), row.title]));
  for (const row of data ?? []) {
    const ht = row.amount_ht_cents != null && Number(row.amount_ht_cents) > 0 ? formatHt(Number(row.amount_ht_cents)) : "—";
    const tva =
      row.amount_tva_cents != null && Number(row.amount_tva_cents) > 0 ? formatHt(Number(row.amount_tva_cents)) : "—";
    const ttc =
      row.amount_ttc_cents != null && Number(row.amount_ttc_cents) > 0 ? formatHt(Number(row.amount_ttc_cents)) : "—";
    const status = row.payment_status || row.status || "—";
    const due = row.due_date ? String(row.due_date).slice(0, 10) : row.due_at ? String(row.due_at).slice(0, 10) : "—";
    lines.push(
      [
        csvEscape(String(row.number || "—")),
        csvEscape(row.issued_at ? String(row.issued_at).slice(0, 10) : "—"),
        csvEscape(titleById.get(String(row.id)) || "—"),
        csvEscape(ht),
        csvEscape(tva),
        csvEscape(ttc),
        csvEscape(String(status)),
        csvEscape(due),
      ].join(";"),
    );
  }

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="export-compta-byound.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
