import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import {
  clientFromDeal,
  loadSaasQuoteDeal,
  saveSaasQuoteDraft,
  snapshotFromDraft,
  type SaasQuoteDraftBody,
} from "@/lib/edge-site/pricing/saas-quote-issue";
import { parseIssuedSaasQuoteNumber } from "@/lib/edge-site/pricing/saas-quote-html";
import { snapshotFromInput } from "@/lib/edge-site/pricing/quote-request";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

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
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const loaded = await loadSaasQuoteDeal(service, id);
  if (!loaded.ok) return NextResponse.json({ error: loaded.error }, { status: loaded.status });

  const client = clientFromDeal(loaded.deal, loaded.snapshot);
  return NextResponse.json({
    quoteNumber: parseIssuedSaasQuoteNumber(loaded.deal.notes),
    snapshot: loaded.snapshot,
    catalog: snapshotFromInput(loaded.snapshot.input),
    client: {
      companyName: client.companyName,
      contactName: client.contactName,
      email: client.email,
      phone: client.phone,
      address: (client.addressLines ?? []).join("\n"),
      siren: client.siren ?? "",
      siret: client.siret ?? "",
    },
  });
}

export async function PATCH(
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

  const loaded = await loadSaasQuoteDeal(service, id);
  if (!loaded.ok) return NextResponse.json({ error: loaded.error }, { status: loaded.status });

  const body = ((await request.json().catch(() => null)) ?? {}) as SaasQuoteDraftBody;
  const snapshot = snapshotFromDraft(loaded.snapshot, body);
  const client = clientFromDeal(loaded.deal, snapshot, body);
  const quoteNumber = await saveSaasQuoteDraft(service, loaded, snapshot, client, true);
  return NextResponse.json({ ok: true, quoteNumber, snapshot });
}
