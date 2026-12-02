import { BUSY_ICS_TITLES } from "@/lib/control/agenda/external";
import { getServiceRoleClient } from "@/lib/supabase/server";

export async function purgeBusyExternalEvents() {
  const db = getServiceRoleClient();
  if (!db) return;
  await db.from("agenda_external_events").delete().in("title", BUSY_ICS_TITLES);
}
