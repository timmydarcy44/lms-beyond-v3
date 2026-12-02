import { NextResponse } from "next/server";
import { invoicePdfFilename } from "@/lib/billing/invoice-pdf";
import { invoicePdfRef } from "@/lib/billing/issue-org-invoice";
import { resolveEntrepriseAssistantAccess } from "@/lib/entreprise/assistant-access";
import { verifyOrgDocQuery } from "@/lib/entreprise/org-doc-signed-url";
import { downloadFormationPdf } from "@/lib/formation-documents/storage";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ invoiceId: string }> };

export async function GET(request: Request, context: Ctx) {
  const { invoiceId } = await context.params;
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const signed = verifyOrgDocQuery(new URL(request.url).searchParams, {
    orgId: access.organizationId,
    kind: "invoice",
    id: invoiceId,
  });
  if (signed.ok === false && signed.error === "mismatch") {
    return NextResponse.json({ error: "Document introuvable" }, { status: 404 });
  }

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const { data: row } = await service
    .from("org_billing_documents")
    .select("id, number, org_id, doc_type, e_invoice_export_stub")
    .eq("id", invoiceId)
    .eq("org_id", access.organizationId)
    .eq("doc_type", "invoice")
    .maybeSingle();
  if (!row) return NextResponse.json({ error: "Facture introuvable" }, { status: 404 });

  const pdf = await downloadFormationPdf(service, invoicePdfRef(row));
  if (!pdf) return NextResponse.json({ error: "PDF indisponible" }, { status: 404 });

  return new NextResponse(new Uint8Array(pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${invoicePdfFilename(String(row.number || invoiceId))}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
