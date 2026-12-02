import { NextResponse } from "next/server";
import { resolveEntrepriseAssistantAccess } from "@/lib/entreprise/assistant-access";
import { isVisibleClientDocument } from "@/lib/entreprise/contract-documents";
import { verifyOrgDocQuery } from "@/lib/entreprise/org-doc-signed-url";
import { loadDossierDocContext } from "@/lib/formation-documents/context";
import { buildFormationDocumentPdf } from "@/lib/formation-documents/pdf";
import { downloadFormationPdf } from "@/lib/formation-documents/storage";
import { resolveFormationPdfBuffer } from "@/lib/formation-documents/vault";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ kind: string; dossierId: string }> };

export async function GET(request: Request, context: Ctx) {
  const { kind, dossierId } = await context.params;
  if (kind !== "devis" && kind !== "convention") {
    return NextResponse.json({ error: "Type non disponible" }, { status: 400 });
  }

  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

  const signed = verifyOrgDocQuery(new URL(request.url).searchParams, {
    orgId: access.organizationId,
    kind,
    id: dossierId,
  });
  if (signed.ok === false && signed.error === "mismatch") {
    return NextResponse.json({ error: "Document introuvable" }, { status: 404 });
  }

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const { data: dossier } = await service
    .from("formation_dossiers")
    .select("id, organization_id")
    .eq("id", dossierId)
    .maybeSingle();
  if (!dossier || String(dossier.organization_id) !== access.organizationId) {
    return NextResponse.json({ error: "Document introuvable" }, { status: 404 });
  }

  const docFull = await service
    .from("formation_documents")
    .select("id, kind, sent_at, file_url, storage_bucket, storage_path")
    .eq("dossier_id", dossierId)
    .eq("kind", kind)
    .maybeSingle();
  const doc =
    docFull.error && /storage_(bucket|path)/i.test(docFull.error.message)
      ? (
          await service
            .from("formation_documents")
            .select("id, kind, sent_at, file_url")
            .eq("dossier_id", dossierId)
            .eq("kind", kind)
            .maybeSingle()
        ).data
      : docFull.data;

  if (
    !doc ||
    !isVisibleClientDocument({ kind, sentAt: doc.sent_at ? String(doc.sent_at) : null })
  ) {
    return NextResponse.json({ error: "Document pas encore transmis" }, { status: 404 });
  }

  const stored = await downloadFormationPdf(service, {
    bucket: doc.storage_bucket ? String(doc.storage_bucket) : null,
    path: doc.storage_path ? String(doc.storage_path) : null,
    fileUrl: doc.file_url ? String(doc.file_url) : null,
  });
  if (stored?.length) {
    return pdfResponse(stored, kind, dossierId);
  }

  const docCtx = await loadDossierDocContext(service, dossierId);
  if (!docCtx) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
  const { buffer } = await resolveFormationPdfBuffer(service, {
    kind,
    ctx: docCtx,
    buildFallback: () => buildFormationDocumentPdf({ ctx: docCtx, kind }),
  });
  if (!buffer?.length) {
    return NextResponse.json({ error: "PDF indisponible" }, { status: 404 });
  }
  return pdfResponse(buffer, kind, dossierId);
}

function pdfResponse(buffer: Buffer, kind: string, dossierId: string) {
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${kind}-${dossierId.slice(0, 8)}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
