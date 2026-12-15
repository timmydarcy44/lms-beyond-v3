import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { isBuyerKind, type PaymentMode } from "@/lib/billing/installments";
import { issueInvoiceFromDossierQuote } from "@/lib/billing/issue-org-invoice";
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

export async function GET(request: NextRequest, context: Ctx) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const { id: orgId } = await context.params;
  const staff = await requireStaff();
  if (!staff) return NextResponse.json({ error: "Réservé au staff Byound" }, { status: 403 });
  const courseId = request.nextUrl.searchParams.get("training_course_id");
  const quotes = await listQuotesForInvoice(staff.service, orgId, courseId);
  return NextResponse.json({ quotes });
}

export async function POST(request: NextRequest, context: Ctx) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const { id: orgId } = await context.params;
  const staff = await requireStaff();
  if (!staff) return NextResponse.json({ error: "Réservé au staff Byound" }, { status: 403 });

  const body = (await request.json().catch(() => ({}))) as {
    dossierId?: string;
    buyerKind?: string;
    mode?: string;
    depositHtCents?: number;
  };
  const dossierId = String(body.dossierId ?? "").trim();
  if (!dossierId) {
    return NextResponse.json({ error: "Choisissez le devis à transformer." }, { status: 400 });
  }
  if (!isBuyerKind(body.buyerKind)) {
    return NextResponse.json({ error: "Choisissez particulier ou professionnel." }, { status: 400 });
  }

  const mode: PaymentMode | undefined = body.mode === "deposit" || body.mode === "full" ? body.mode : undefined;
  const result = await issueInvoiceFromDossierQuote(staff.service, {
    orgId,
    dossierId,
    actorUserId: staff.userId,
    buyerKind: body.buyerKind,
    mode,
    depositHtCents: Number.isFinite(Number(body.depositHtCents)) ? Number(body.depositHtCents) : null,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error, code: result.code }, { status: 400 });
  }
  return NextResponse.json({ ok: true, invoice: result });
}
