import { NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import {
  addCalendarDaysKey,
  loadStaffDatedActions,
  parisTodayKey,
  staffOwnerMatches,
} from "@/lib/control/staff-action-reminders";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

export async function GET() {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  if (!(await isSuperAdmin())) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const supabase = await getServerClient();
  const db = getServiceRoleClient();
  if (!supabase || !db) return NextResponse.json({ today: [], tomorrow: [] });
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email ?? "";
  const todayKey = parisTodayKey();
  const tomorrowKey = addCalendarDaysKey(todayKey, 1);
  const actions = await loadStaffDatedActions(db, { fromDate: todayKey, toDate: tomorrowKey });
  const mine = actions.filter((action) => staffOwnerMatches(email, action.ownerEmail));
  return NextResponse.json({
    todayKey,
    tomorrowKey,
    today: mine.filter((action) => action.dueDate === todayKey),
    tomorrow: mine.filter((action) => action.dueDate === tomorrowKey),
  });
}
