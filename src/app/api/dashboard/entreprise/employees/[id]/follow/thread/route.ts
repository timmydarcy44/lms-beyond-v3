import { NextRequest, NextResponse } from "next/server";
import {
  appendDemoFollowThread,
  ensureDemoObjectifsSeed,
  getDemoFollowState,
  isVirtualFollowEmployeeId,
  resolveDemoHelp,
} from "@/lib/entreprise/follow-demo-store";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: employeeId } = await context.params;
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const missionId = request.nextUrl.searchParams.get("missionId");
  if (isVirtualFollowEmployeeId(employeeId)) {
    ensureDemoObjectifsSeed();
    const state = getDemoFollowState(employeeId);
    return NextResponse.json({
      thread: missionId ? state.thread.filter((row) => row.mission_id === missionId) : state.thread,
      interview_prep: state.interview_prep ?? null,
    });
  }
  const service = getServiceRoleClient();
  if (!service || !("organizationId" in access) || !access.organizationId) {
    return NextResponse.json({ thread: [], interview_prep: null });
  }
  let query = service
    .from("employee_follow_thread")
    .select("*")
    .eq("employee_id", employeeId)
    .eq("organization_id", access.organizationId)
    .order("created_at", { ascending: false })
    .limit(120);
  if (missionId) query = query.eq("mission_id", missionId);
  const { data } = await query;
  const { data: employee } = await service.from("employees").select("interview_prep").eq("id", employeeId).maybeSingle();
  return NextResponse.json({
    thread: data ?? [],
    interview_prep: employee && "interview_prep" in employee ? employee.interview_prep : null,
  });
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: employeeId } = await context.params;
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const action = String(body?.action ?? "reply");
  const missionId = String(body?.mission_id ?? "");
  const text = String(body?.body ?? "").trim();
  const threadId = String(body?.thread_id ?? "");
  const label = "organizationId" in access ? access.viewer.prenom || "Manager" : "Manager";

  if (isVirtualFollowEmployeeId(employeeId)) {
    if (action === "resolve" && threadId) {
      resolveDemoHelp(threadId, label);
      return NextResponse.json({ ok: true });
    }
    appendDemoFollowThread(missionId, {
      id: crypto.randomUUID(),
      mission_id: missionId,
      kind: "reply",
      author_role: "manager",
      author_label: label,
      body: text,
      value: null,
      period_label: null,
      file_name: null,
      link_url: null,
      help_type: null,
      help_status: null,
      resolved_at: null,
      resolved_by_label: null,
      created_at: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true });
  }

  const service = getServiceRoleClient();
  if (!service || !("organizationId" in access) || !access.organizationId) {
    return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  }
  if (action === "resolve" && threadId) {
    await service
      .from("employee_follow_thread")
      .update({
        help_status: "resolved",
        resolved_at: new Date().toISOString(),
        resolved_by_label: label,
        kind: "help_resolved",
      })
      .eq("id", threadId)
      .eq("employee_id", employeeId);
    return NextResponse.json({ ok: true });
  }
  await service.from("employee_follow_thread").insert({
    organization_id: access.organizationId,
    employee_id: employeeId,
    mission_id: missionId || null,
    kind: "reply",
    author_role: "manager",
    author_label: label,
    body: text,
    created_by: access.userId,
  });
  return NextResponse.json({ ok: true });
}
