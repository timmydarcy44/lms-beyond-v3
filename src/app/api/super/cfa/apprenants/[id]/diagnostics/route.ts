import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { loadEmployeeTestResults } from "@/lib/entreprise/employee-profile-diagnostics";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireSuperAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await context.params;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const app = await db.from("cfa_applications").select("profile_id").eq("id", id).maybeSingle();
  const profileId = String((app.data as { profile_id?: string | null } | null)?.profile_id ?? "").trim();
  if (!profileId) {
    return NextResponse.json({
      profile_id: null,
      disc: null,
      idmc_score: null,
      idmc_axes: null,
      soft_skills: [],
      updated_at: null,
    });
  }
  const results = await loadEmployeeTestResults(db, profileId);
  return NextResponse.json({ profile_id: profileId, ...results });
}
