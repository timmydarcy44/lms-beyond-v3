import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { isBuyerKind, type PaymentMode } from "@/lib/billing/installments";
import { previewInvoiceFromDossierQuote } from "@/lib/billing/issue-org-invoice";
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
  const buyerKindRaw = request.nextUrl.searchParams.get("buyerKind");
  if (!dossierId) {
    return NextResponse.json({ error: "Choisissez le devis." }, { status: 400 });
  }
  if (!isBuyerKind(buyerKindRaw)) {
    return NextResponse.json({ error: "Choisissez particulier ou professionnel." }, { status: 400 });
  }
  const modeRaw = request.nextUrl.searchParams.get("mode");
  const mode: PaymentMode | undefined = modeRaw === "deposit" || modeRaw === "full" ? modeRaw : undefined;
  const depositRaw = request.nextUrl.searchParams.get("depositHtCents");
  const depositHtCents = depositRaw != null && depositRaw !== "" ? Number(depositRaw) : null;

  const result = await previewInvoiceFromDossierQuote(service, {
    orgId,
    dossierId,
    buyerKind: buyerKindRaw,
    mode,
    depositHtCents: Number.isFinite(depositHtCents) ? depositHtCents : null,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error, code: result.code }, { status: 400 });
  }
  return NextResponse.json({
    html: result.html,
    installment: result.installment,
    quote: result.quote,
    buyerKind: result.buyerKind,
  });
}
