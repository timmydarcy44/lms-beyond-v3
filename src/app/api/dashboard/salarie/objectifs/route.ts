import { NextRequest, NextResponse } from "next/server";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import {
  ensureDemoObjectifsSeed,
  getDemoInterviewPrep,
  listDemoFollowItems,
  setDemoInterviewPrep,
} from "@/lib/entreprise/follow-demo-store";
import { resolveEmployeeIdForUser } from "@/lib/learner/resolve-employee-id";
import { publicObjectif, toObjectifRow } from "@/lib/salarie/objectifs-model";
import { createSupabaseServerClient, getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const SELECT =
  "id, kind, title, description, due_date, status, metric_label, start_value, current_value, target_value, deliverable, manager_why, proof_required, unit, decided_at, manager_name, last_update_at, last_update_value, last_update_period, checkpoint_months, formation_id, skill_labels, proof_file_name, visible_to_employee, created_at";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const employeeId = await resolveEmployeeIdForUser(db, user.id, user.email);
  let query = db.from("employee_missions").select(SELECT).neq("status", "cancelled");
  if (employeeId) query = query.or(`profile_id.eq.${user.id},employee_id.eq.${employeeId}`);
  else query = query.eq("profile_id", user.id);
  const { data, error } = await query;
  const dbItems = error
    ? []
    : (data ?? [])
        .filter((row) => (row as { visible_to_employee?: boolean }).visible_to_employee !== false)
        .map((row) => publicObjectif(toObjectifRow(row as Record<string, unknown>)));

  if (isJadeDemoEmail(user.email)) {
    ensureDemoObjectifsSeed();
    const demoItems = listDemoFollowItems()
      .filter((row) => row.visible_to_employee !== false)
      .map((row) => publicObjectif(toObjectifRow(row as unknown as Record<string, unknown>)));
    const seen = new Set(dbItems.map((row) => row.id));
    const items = [...dbItems, ...demoItems.filter((row) => !seen.has(row.id))];
    return NextResponse.json({
      items,
      pending_updates: items.filter((row) => row.ui_status === "needs_update").length,
      interview_prep: getDemoInterviewPrep(),
    });
  }

  const items = dbItems;
  const { data: employee } = employeeId
    ? await db.from("employees").select("interview_prep").eq("id", employeeId).maybeSingle()
    : { data: null };
  return NextResponse.json({
    items,
    pending_updates: items.filter((row) => row.ui_status === "needs_update").length,
    interview_prep: employee && "interview_prep" in employee ? employee.interview_prep : null,
  });
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { interview_prep?: string } | null;
  const text = String(body?.interview_prep ?? "").trim();
  if (isJadeDemoEmail(user.email)) {
    setDemoInterviewPrep(text);
    return NextResponse.json({ ok: true });
  }
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const employeeId = await resolveEmployeeIdForUser(db, user.id, user.email);
  if (!employeeId) return NextResponse.json({ error: "Collaborateur introuvable" }, { status: 404 });
  const { error } = await db
    .from("employees")
    .update({ interview_prep: text || null, interview_prep_at: new Date().toISOString() })
    .eq("id", employeeId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
