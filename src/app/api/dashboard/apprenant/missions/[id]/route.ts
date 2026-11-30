import { NextResponse } from "next/server";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import {
  JADE_DISC_SCORES,
  JADE_IDMC_AXES,
  JADE_SOFT_SKILLS_RADAR,
} from "@/lib/demo/jade-dashboard-mocks";
import { listDemoFollowItems } from "@/lib/entreprise/follow-demo-store";
import { loadEmployeeTestResults } from "@/lib/entreprise/employee-profile-diagnostics";
import { buildLeanFollowContext } from "@/lib/entreprise/follow-lean-context";
import { resolveEmployeeIdForUser } from "@/lib/learner/resolve-employee-id";
import { createSupabaseServerClient, getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function jadeTestSnapshot() {
  return {
    disc: JADE_DISC_SCORES,
    idmc_score: 73,
    idmc_axes: JADE_IDMC_AXES,
    soft_skills: JADE_SOFT_SKILLS_RADAR,
    updated_at: null,
  };
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  if (isJadeDemoEmail(user.email)) {
    const mission = listDemoFollowItems().find((row) => row.id === id && row.visible_to_employee !== false);
    if (!mission) return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });
    return NextResponse.json({
      mission,
      lean: buildLeanFollowContext(jadeTestSnapshot(), mission),
    });
  }

  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const employeeId = await resolveEmployeeIdForUser(db, user.id, user.email);
  let query = db.from("employee_missions").select("*").eq("id", id);
  if (employeeId) query = query.or(`profile_id.eq.${user.id},employee_id.eq.${employeeId}`);
  else query = query.eq("profile_id", user.id);
  const { data: mission, error } = await query.maybeSingle();
  if (error || !mission) return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });
  if ((mission as { visible_to_employee?: boolean }).visible_to_employee === false) {
    return NextResponse.json({ error: "Mission introuvable" }, { status: 404 });
  }

  const results = await loadEmployeeTestResults(db, user.id);
  return NextResponse.json({
    mission,
    lean: buildLeanFollowContext(results, mission),
  });
}
