import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { renderSaasQuoteForDeal, type SaasQuoteDraftBody } from "@/lib/edge-site/pricing/saas-quote-issue";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  if (!(await isSuperAdmin())) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }
  const { id } = await params;
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const body = ((await request.json().catch(() => null)) ?? {}) as SaasQuoteDraftBody;
  const rendered = await renderSaasQuoteForDeal(service, id, { body, pdf: false });
  if (!rendered.ok) return NextResponse.json({ error: rendered.error }, { status: rendered.status });

  return NextResponse.json({
    html: `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="color-scheme" content="light"></head><body>${rendered.quote.html}</body></html>`,
    quoteNumber: rendered.quote.quoteNumber,
    monthlyCents: rendered.quote.snapshot.quote.monthlyCents,
    yearlyCents: rendered.quote.snapshot.quote.yearlyCents,
  });
}
