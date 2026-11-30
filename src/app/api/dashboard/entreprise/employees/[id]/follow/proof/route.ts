import { NextRequest, NextResponse } from "next/server";
import { getDemoFollowState, isVirtualFollowEmployeeId } from "@/lib/entreprise/follow-demo-store";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: employeeId } = await context.params;
  const itemId = request.nextUrl.searchParams.get("itemId")?.trim();
  if (!itemId) return NextResponse.json({ error: "itemId requis" }, { status: 400 });

  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if (!("organizationId" in access) || !access.organizationId) {
    return NextResponse.json({ error: "Organisation non configurée" }, { status: 400 });
  }

  if (isVirtualFollowEmployeeId(employeeId)) {
    const item = getDemoFollowState(employeeId).items.find((row) => row.id === itemId);
    if (!item?.proof_file_name) return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
    return NextResponse.json({ error: "Fichier démo non stocké — le nom est visible dans la fiche." }, { status: 400 });
  }

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const { data: item } = await service
    .from("employee_missions")
    .select("id, proof_file_path, proof_file_name")
    .eq("id", itemId)
    .eq("employee_id", employeeId)
    .eq("organization_id", access.organizationId)
    .maybeSingle();
  if (!item?.proof_file_path) return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
  const { data, error } = await service.storage.from("hr-private").createSignedUrl(item.proof_file_path, 60 * 10);
  if (error || !data?.signedUrl) return NextResponse.json({ error: error?.message ?? "Lien indisponible" }, { status: 400 });
  return NextResponse.redirect(data.signedUrl);
}
