import { NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { invoicePdfFilename } from "@/lib/billing/invoice-pdf";
import { invoicePdfRef } from "@/lib/billing/issue-org-invoice";
import { downloadFormationPdf } from "@/lib/formation-documents/storage";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; invoiceId: string }> };

export async function GET(_request: Request, context: Ctx) {
  const { id: orgId, invoiceId } = await context.params;
  if (!(await isSuperAdmin())) {
    return NextResponse.json({ error: "Réservé au staff Byound" }, { status: 403 });
  }
  const supabase = await getServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const full = await service
    .from("org_billing_documents")
    .select("id, number, org_id, doc_type, e_invoice_export_stub")
    .eq("id", invoiceId)
    .eq("org_id", orgId)
    .eq("doc_type", "invoice")
    .maybeSingle();
  const row =
    full.error && /e_invoice_export_stub/i.test(full.error.message)
      ? (
          await service
            .from("org_billing_documents")
            .select("id, number, org_id, doc_type")
            .eq("id", invoiceId)
            .eq("org_id", orgId)
            .eq("doc_type", "invoice")
            .maybeSingle()
        ).data
      : full.data;
  if (!row) return NextResponse.json({ error: "Facture introuvable" }, { status: 404 });

  const ref = invoicePdfRef(row);
  const pdf = await downloadFormationPdf(service, ref);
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
