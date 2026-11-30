import { NextRequest, NextResponse } from "next/server";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: employeeId } = await context.params;
  const docId = request.nextUrl.searchParams.get("docId")?.trim();
  if (!docId) return NextResponse.json({ error: "docId requis" }, { status: 400 });

  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if (!("organizationId" in access) || !access.organizationId) {
    return NextResponse.json({ error: "Organisation non configurée" }, { status: 400 });
  }
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const { data: doc } = await service
    .from("employee_hr_documents")
    .select("id, file_url, file_name")
    .eq("id", docId)
    .eq("employee_id", employeeId)
    .eq("organization_id", access.organizationId)
    .maybeSingle();
  if (!doc?.file_url) return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });

  if (/^https?:\/\//i.test(doc.file_url)) {
    return NextResponse.redirect(doc.file_url);
  }

  const { data, error } = await service.storage.from("hr-private").createSignedUrl(doc.file_url, 60 * 10);
  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: error?.message ?? "Lien indisponible" }, { status: 400 });
  }
  return NextResponse.redirect(data.signedUrl);
}
