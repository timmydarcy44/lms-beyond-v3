import { NextRequest, NextResponse } from "next/server";
import { isVirtualFollowEmployeeId } from "@/lib/entreprise/follow-demo-store";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: employeeId } = await context.params;
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  if (!("organizationId" in access) || !access.organizationId) {
    return NextResponse.json({ items: [] });
  }
  if (isVirtualFollowEmployeeId(employeeId)) {
    return NextResponse.json({ items: [] });
  }
  const { data, error } = await service
    .from("employee_follow_events")
    .select("id, kind, title, description, occurred_at, author_label, file_url, created_at")
    .eq("employee_id", employeeId)
    .eq("organization_id", access.organizationId)
    .order("occurred_at", { ascending: false })
    .limit(80);
  if (error) return NextResponse.json({ items: [] });
  return NextResponse.json({ items: data ?? [] });
}
