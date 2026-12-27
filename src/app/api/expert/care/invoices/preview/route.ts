import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { missingRelation, requireCareExpert } from "@/lib/expert/care-auth";
import { followUpLabel } from "@/lib/expert/care-client-fields";
import { careInvoicePdfBuffer, fetchCareLogoPng } from "@/lib/expert/care-invoice-pdf";
import { parseRegistrationMeta } from "@/lib/expert/expert-registration-meta";
import { loadExpertSpace } from "@/lib/expert/space-server";
import { eurosToCents } from "@/lib/entreprise/offer-conditions";

export async function POST(req: NextRequest) {
  const gate = await requireCareExpert();
  if (!gate.ok) return gate.response;
  const body = await req.json().catch(() => ({}));
  const clientId = String(body?.clientId ?? "").trim();
  if (!clientId) return NextResponse.json({ error: "Choisissez un membre." }, { status: 400 });

  const { data: client, error } = await gate.db
    .from("expert_care_clients")
    .select("id,first_name,last_name,email,address_line,postal_code,city,follow_up")
    .eq("id", clientId)
    .eq("expert_id", gate.expertId)
    .maybeSingle();
  if (error && !missingRelation(error)) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!client) return NextResponse.json({ error: "Membre introuvable" }, { status: 404 });

  const lines = (Array.isArray(body?.lines) ? body.lines : [])
    .map((row: { label?: string; cents?: number; amount?: string }) => {
      const cents =
        typeof row.cents === "number" && Number.isFinite(row.cents)
          ? Math.max(0, Math.round(row.cents))
          : eurosToCents(String(row.amount ?? "")) ?? 0;
      return { label: String(row.label ?? "Prestation").trim() || "Prestation", cents };
    })
    .filter((line: { cents: number }) => line.cents > 0);
  if (!lines.length) {
    return NextResponse.json({ error: "Ajoutez au moins une prestation." }, { status: 400 });
  }

  const space = await loadExpertSpace();
  const session = await getSession();
  const expertRow = await gate.db.from("experts").select("references").eq("id", gate.expertId).maybeSingle();
  const billing = parseRegistrationMeta(expertRow.data?.references);
  const issuedAt = new Date();
  const invoiceNumber = `BYC-${issuedAt.toISOString().slice(0, 10).replaceAll("-", "")}-${client.id.slice(0, 6).toUpperCase()}`;
  const pdf = careInvoicePdfBuffer({
    invoiceNumber,
    issuedAt,
    expertName: space.profile.name,
    expertHeadline: space.profile.headline,
    expertEmail: billing?.legal_email ?? space.profile.legalEmail ?? session?.email ?? null,
    legalName: billing?.legal_name ?? space.profile.legalName ?? null,
    siret: billing?.siret ?? space.profile.siret ?? null,
    legalAddress: billing?.legal_address ?? space.profile.legalAddress ?? null,
    legalPhone: billing?.legal_phone ?? space.profile.legalPhone ?? null,
    legalEmail: billing?.legal_email ?? space.profile.legalEmail ?? null,
    vatLiable: billing?.vat_liable ?? space.profile.vatLiable ?? false,
    clientFirstName: client.first_name,
    clientLastName: client.last_name,
    clientEmail: client.email,
    clientAddressLine: String(body?.address_line ?? client.address_line ?? "").trim(),
    clientPostalCode: String(body?.postal_code ?? client.postal_code ?? "").trim(),
    clientCity: String(body?.city ?? client.city ?? "").trim(),
    followUpLabel: followUpLabel(client),
    lines,
    logoPng: await fetchCareLogoPng(),
  });
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="apercu-facture.pdf"',
      "Cache-Control": "no-store",
    },
  });
}
