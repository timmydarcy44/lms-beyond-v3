import { NextResponse } from "next/server";
import { invoiceStub } from "@/lib/billing/issue-org-invoice";
import { resolveEntrepriseAssistantAccess } from "@/lib/entreprise/assistant-access";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const full = await service
    .from("org_billing_documents")
    .select("id, number, status, issued_at, due_at, amount_ht_cents, amount_ttc_cents, sale_type, e_invoice_export_stub")
    .eq("org_id", access.organizationId)
    .eq("doc_type", "invoice")
    .order("issued_at", { ascending: false });

  const { data, error } = full.error && /e_invoice_export_stub|amount_ttc/i.test(full.error.message)
    ? await service
        .from("org_billing_documents")
        .select("id, number, status, issued_at, due_at, amount_ht_cents, sale_type")
        .eq("org_id", access.organizationId)
        .eq("doc_type", "invoice")
        .order("issued_at", { ascending: false })
    : full;

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const invoices = (data ?? []).map((row) => {
    const stub = invoiceStub(row);
    return {
      id: row.id,
      number: row.number,
      status: row.status,
      issued_at: row.issued_at,
      due_at: row.due_at,
      amount_ht_cents: row.amount_ht_cents,
      amount_ttc_cents: row.amount_ttc_cents,
      sale_type: row.sale_type,
      object_label: stub.object_label ? String(stub.object_label) : null,
      training_course_id: stub.training_course_id ? String(stub.training_course_id) : null,
    };
  });

  return NextResponse.json({ invoices });
}
