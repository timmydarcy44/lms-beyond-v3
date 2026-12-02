import { NextRequest, NextResponse } from "next/server";
import { resolveEntrepriseAssistantAccess } from "@/lib/entreprise/assistant-access";
import { loadOrgBillingHub } from "@/lib/entreprise/list-org-billing-hub";
import { loadOrgFormationPdf, loadOrgInvoicePdf } from "@/lib/entreprise/load-org-document-pdf";
import { verifyOrgDocQuery } from "@/lib/entreprise/org-doc-signed-url";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { buildZipStoreBytes } from "@/lib/zip-store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const group = request.nextUrl.searchParams.get("group") || "all";
  const signed = verifyOrgDocQuery(request.nextUrl.searchParams, {
    orgId: access.organizationId,
    kind: "zip",
    id: group,
  });
  if (request.nextUrl.searchParams.has("t") && request.nextUrl.searchParams.has("s") && !signed.ok) {
    if (signed.error === "mismatch") {
      return NextResponse.json({ error: "Document introuvable" }, { status: 404 });
    }
  }

  const hub = await loadOrgBillingHub(service, access.organizationId);
  const groups = group === "all" ? hub.groups : hub.groups.filter((item) => item.id === group);
  const files: Array<{ name: string; content: Uint8Array }> = [];
  const used = new Set<string>();

  for (const item of groups) {
    for (const tile of [item.chain.devis, item.chain.convention, item.chain.invoice]) {
      if (!tile.href) continue;
      const slug = item.title.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40) || "formation";
      if (tile.kind === "invoice") {
        const match = tile.href.match(/factures\/([^/?]+)/);
        const invoiceId = match?.[1];
        if (!invoiceId || used.has(`invoice:${invoiceId}`)) continue;
        used.add(`invoice:${invoiceId}`);
        const pdf = await loadOrgInvoicePdf(service, { orgId: access.organizationId, invoiceId });
        if (pdf) files.push({ name: `${slug}-${pdf.number}.pdf`, content: new Uint8Array(pdf.buffer) });
      } else {
        const match = tile.href.match(/documents\/(devis|convention)\/([^/?]+)/);
        const dossierId = match?.[2];
        if (!dossierId || used.has(`${tile.kind}:${dossierId}`)) continue;
        used.add(`${tile.kind}:${dossierId}`);
        const pdf = await loadOrgFormationPdf(service, {
          orgId: access.organizationId,
          kind: tile.kind,
          dossierId,
        });
        if (pdf) files.push({ name: `${slug}-${tile.kind}.pdf`, content: new Uint8Array(pdf) });
      }
    }
  }

  if (!files.length) return NextResponse.json({ error: "Aucun PDF disponible" }, { status: 404 });
  const zip = buildZipStoreBytes(files);
  return new NextResponse(Buffer.from(zip), {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="documents-byound.zip"',
      "Cache-Control": "private, no-store",
    },
  });
}
