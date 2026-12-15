import { NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { sendOrgInvoiceEmail } from "@/lib/billing/issue-org-invoice";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; invoiceId: string }> };

export async function POST(_request: Request, context: Ctx) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const { id: orgId, invoiceId } = await context.params;
  const supabase = await getServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user || !(await isSuperAdmin())) {
    return NextResponse.json({ error: "Réservé au staff Byound" }, { status: 403 });
  }
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const result = await sendOrgInvoiceEmail(service, {
    orgId,
    invoiceId,
    actorUserId: data.user.id,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error, code: result.code }, { status: 400 });
  }
  return NextResponse.json({ ok: true, to: result.to });
}
