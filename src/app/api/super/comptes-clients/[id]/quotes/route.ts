import { NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { issueOrgQuoteFromDossier } from "@/lib/billing/issue-org-quote";
import { listQuotesForInvoice } from "@/lib/billing/quotes-to-invoice";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function requireStaff() {
  const supabase = await getServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user || !(await isSuperAdmin())) return null;
  const service = getServiceRoleClient();
  if (!service) return null;
  return { userId: data.user.id, service };
}

export async function GET(_request: Request, context: Ctx) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const { id: orgId } = await context.params;
  const staff = await requireStaff();
  if (!staff) return NextResponse.json({ error: "Réservé au staff Byound" }, { status: 403 });
  const quotes = await listQuotesForInvoice(staff.service, orgId);
  return NextResponse.json({ quotes });
}

export async function POST(request: Request, context: Ctx) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const { id: orgId } = await context.params;
  const staff = await requireStaff();
  if (!staff) return NextResponse.json({ error: "Réservé au staff Byound" }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { dossierId?: string };
  const dossierId = String(body.dossierId ?? "").trim();
  if (!dossierId) {
    return NextResponse.json({ error: "Choisissez la formation à deviser." }, { status: 400 });
  }
  const result = await issueOrgQuoteFromDossier(staff.service, {
    orgId,
    dossierId,
    actorUserId: staff.userId,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error, code: result.code }, { status: 400 });
  }
  const quotes = await listQuotesForInvoice(staff.service, orgId);
  return NextResponse.json({ ok: true, quote: result, quotes });
}
