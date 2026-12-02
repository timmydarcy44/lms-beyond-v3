import { BUSY_ICS_TITLES } from "@/lib/control/agenda/external";
import { getServiceRoleClient } from "@/lib/supabase/server";

export async function purgeBusyExternalEvents() {
  const db = getServiceRoleClient();
  if (!db) return;
  const feeds = await db.from("agenda_external_feeds").select("id, import_mode");
  const busyFeeds = (feeds.data ?? []).filter((row) => row.import_mode !== "full").map((row) => String(row.id));
  if (busyFeeds.length) await db.from("agenda_external_events").delete().in("feed_id", busyFeeds);
  await db.from("agenda_external_events").delete().in("title", BUSY_ICS_TITLES);
  await db.from("agenda_external_events").delete().is("title", null);
  await db.from("agenda_external_events").delete().eq("title", "");
}
