import { redirect } from "next/navigation";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { getServerClient } from "@/lib/supabase/server";
import { addCalendarDaysKey } from "@/lib/control/staff-action-owner";
import { agendaTodayKey, startOfWeekMonday } from "@/lib/control/agenda/dates";
import { loadAgendaBoard } from "@/lib/control/agenda/load";
import { TeamAgendaClient } from "@/components/control/agenda/team-agenda-client";

export const dynamic = "force-dynamic";

export default async function SuperTeamAgendaPage() {
  if (!(await isSuperAdmin())) redirect("/dashboard");
  const supabase = await getServerClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const today = agendaTodayKey();
  const from = `${addCalendarDaysKey(startOfWeekMonday(today), -14)}T00:00:00.000Z`;
  const to = `${addCalendarDaysKey(startOfWeekMonday(today), 120)}T00:00:00.000Z`;
  const board = await loadAgendaBoard(user.id, { from, to });
  return <TeamAgendaClient initial={board} />;
}
