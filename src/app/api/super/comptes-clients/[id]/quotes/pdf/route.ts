import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { loadStaffQuotePdf } from "@/lib/billing/issue-org-quote";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Ctx) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const { id: orgId } = await context.params;
  const supabase = await getServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user || !(await isSuperAdmin())) {
    return NextResponse.json({ error: "Réservé au staff Byound" }, { status: 403 });
  }
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const dossierId = String(request.nextUrl.searchParams.get("dossierId") ?? "").trim();
  if (!dossierId) {
    return NextResponse.json({ error: "Choisissez le devis." }, { status: 400 });
  }
  const pdf = await loadStaffQuotePdf(service, { orgId, dossierId });
  if (!pdf) {
    return NextResponse.json({ error: "PDF du devis indisponible." }, { status: 404 });
  }
  const filename = `${pdf.quoteNumber || `devis-${dossierId.slice(0, 8)}`}.pdf`;
  return new NextResponse(new Uint8Array(pdf.buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
