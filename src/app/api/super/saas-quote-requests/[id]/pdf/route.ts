import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { renderSaasQuoteForDeal, type SaasQuoteDraftBody } from "@/lib/edge-site/pricing/saas-quote-issue";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function pdfResponse(
  id: string,
  body: SaasQuoteDraftBody | null,
) {
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const rendered = await renderSaasQuoteForDeal(service, id, { body, pdf: true });
  if (!rendered.ok) return NextResponse.json({ error: rendered.error }, { status: rendered.status });
  return new NextResponse(new Uint8Array(rendered.quote.pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${rendered.quote.filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  if (!(await isSuperAdmin())) {
    return NextResponse.json({ error: "Accès non autorisé" }, { status: 403 });
  }
  const { id } = await params;
  return pdfResponse(id, null);
}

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
  const body = ((await request.json().catch(() => null)) ?? {}) as SaasQuoteDraftBody;
  return pdfResponse(id, body);
}
