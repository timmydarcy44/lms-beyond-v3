import { NextRequest, NextResponse } from "next/server";
import { ensureDemoObjectifsSeed, getDemoFollowState, isVirtualFollowEmployeeId } from "@/lib/entreprise/follow-demo-store";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const KINDS = new Set(["objective", "mission", "formation"]);

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: employeeId } = await context.params;
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  if (!("organizationId" in access) || !access.organizationId) {
    return NextResponse.json({ error: "Organisation non configurée" }, { status: 400 });
  }
  if (isVirtualFollowEmployeeId(employeeId)) {
    ensureDemoObjectifsSeed();
    return NextResponse.json({ items: getDemoFollowState(employeeId).items });
  }

  const query = await service
    .from("employee_missions")
    .select(
      "id, kind, title, description, due_date, status, progress_pct, metric_label, start_value, current_value, target_value, deliverable, visible_to_employee, checkpoint_months, skill_labels, formation_id, external_org, modules_done, modules_total, proof_text, proof_file_path, proof_file_name, proof_submitted_at, difficulty_text, difficulty_at, manager_why, proof_required, unit, decided_at, manager_name, last_update_at, last_update_value, last_update_period, created_at, updated_at",
    )
    .eq("employee_id", employeeId)
    .eq("organization_id", access.organizationId)
    .order("created_at", { ascending: false });

  if (query.error) {
    const fallback = await service
      .from("employee_missions")
      .select("id, title, description, due_date, status, created_at, updated_at")
      .eq("employee_id", employeeId)
      .eq("organization_id", access.organizationId)
      .order("created_at", { ascending: false });
    return NextResponse.json({ items: (fallback.data ?? []).map((row) => ({ ...row, kind: "mission" })) });
  }
  return NextResponse.json({ items: query.data ?? [] });
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: employeeId } = await context.params;
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if (!("organizationId" in access) || !access.organizationId) {
    return NextResponse.json({ error: "Organisation non configurée" }, { status: 400 });
  }
  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const kind = String(body?.kind ?? "mission");
  if (!KINDS.has(kind)) return NextResponse.json({ error: "Type invalide" }, { status: 400 });
  const title = String(body?.title ?? "").trim();
  if (!title) return NextResponse.json({ error: "Intitulé requis" }, { status: 400 });

  const { data: employee } = await service
    .from("employees")
    .select("id, profile_id, email, company_id")
    .eq("id", employeeId)
    .eq("company_id", access.organizationId)
    .maybeSingle();
  if (!employee) return NextResponse.json({ error: "Collaborateur introuvable" }, { status: 404 });

  const insert = {
    organization_id: access.organizationId,
    employee_id: employeeId,
    profile_id: employee.profile_id ?? null,
    kind,
    title,
    description: String(body?.description ?? "").trim() || null,
    due_date: body?.due_date ? String(body.due_date).slice(0, 10) : null,
    status: "in_progress",
    progress_pct: body?.progress_pct != null ? Number(body.progress_pct) : null,
    metric_label: String(body?.metric_label ?? "").trim() || null,
    start_value: body?.start_value != null ? Number(body.start_value) : null,
    current_value: body?.current_value != null ? Number(body.current_value) : null,
    target_value: body?.target_value != null ? Number(body.target_value) : null,
    deliverable: String(body?.deliverable ?? "").trim() || null,
    visible_to_employee: body?.visible_to_employee !== false,
    checkpoint_months: body?.checkpoint_months ? Number(body.checkpoint_months) : null,
    skill_labels: Array.isArray(body?.skill_labels) ? body.skill_labels.map(String) : [],
    formation_id: body?.formation_id ? String(body.formation_id) : null,
    external_org: String(body?.external_org ?? "").trim() || null,
    modules_done: body?.modules_done != null ? Number(body.modules_done) : null,
    modules_total: body?.modules_total != null ? Number(body.modules_total) : null,
    source_interview_id: body?.source_interview_id ? String(body.source_interview_id) : null,
    decided_at_interview_id: body?.decided_at_interview_id ? String(body.decided_at_interview_id) : null,
    manager_why: String(body?.manager_why ?? "").trim() || null,
    proof_required: body?.proof_required === true,
    unit: String(body?.unit ?? "").trim() || null,
    decided_at: body?.decided_at ? String(body.decided_at).slice(0, 10) : new Date().toISOString().slice(0, 10),
    manager_name: [access.viewer.prenom, access.viewer.nom].filter(Boolean).join(" ") || null,
    created_by: access.userId,
  };

  const { data: item, error } = await service.from("employee_missions").insert(insert).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await service.from("employee_follow_events").insert({
    organization_id: access.organizationId,
    employee_id: employeeId,
    kind,
    title: kind === "objective" ? `Objectif fixé · ${title}` : kind === "formation" ? `Formation assignée · ${title}` : `Mission confiée · ${title}`,
    description: insert.description,
    occurred_at: new Date().toISOString().slice(0, 10),
    author_label: "par le manager",
    created_by: access.userId,
  });

  return NextResponse.json({ item });
}
