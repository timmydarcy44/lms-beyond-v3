import { NextRequest, NextResponse } from "next/server";
import { missingRelation, requireCareExpert } from "@/lib/expert/care-auth";
import { followUpLabel } from "@/lib/expert/care-client-fields";
import { careInvoicePdfBuffer, fetchCareLogoPng } from "@/lib/expert/care-invoice-pdf";
import { issuerToPdfFields, loadCareInvoiceIssuer, nextCareInvoiceNumber } from "@/lib/expert/care-invoice-issuer";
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

  const issuer = await loadCareInvoiceIssuer(gate.db, gate.expertId);
  const issuedAt = new Date();
  const invoiceNumber = await nextCareInvoiceNumber(gate.db, gate.expertId);
  const pdf = careInvoicePdfBuffer({
    invoiceNumber,
    issuedAt,
    ...issuerToPdfFields(issuer),
    logoPng: await fetchCareLogoPng(),
    clientFirstName: client.first_name,
    clientLastName: client.last_name,
    clientEmail: client.email,
    clientAddressLine: String(body?.address_line ?? client.address_line ?? "").trim(),
    clientPostalCode: String(body?.postal_code ?? client.postal_code ?? "").trim(),
    clientCity: String(body?.city ?? client.city ?? "").trim(),
    followUpLabel: followUpLabel(client),
    lines,
  });
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="apercu-facture.pdf"',
      "Cache-Control": "no-store",
    },
  });
}
