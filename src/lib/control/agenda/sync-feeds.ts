import { addCalendarDaysKey } from "@/lib/control/staff-action-owner";
import { agendaTodayKey } from "@/lib/control/agenda/dates";
import { decryptIcsUrl } from "@/lib/control/agenda/ics-crypto";
import { downloadIcs, parseIcsWindow } from "@/lib/control/agenda/ics-parse";
import { isBusyIcsTitle } from "@/lib/control/agenda/external";
import { purgeBusyExternalEvents } from "@/lib/control/agenda/purge-busy";
import { getServiceRoleClient } from "@/lib/supabase/server";

type FeedRow = {
  id: string;
  user_id: string;
  import_mode: "busy_only" | "full";
  ics_url_encrypted: string;
  enabled: boolean;
};

export async function syncAgendaFeeds(options?: { userId?: string; feedId?: string }) {
  const db = getServiceRoleClient();
  if (!db) return { ok: false as const, synced: 0, errors: 1, skipped: "service indisponible" };
  let query = db
    .from("agenda_external_feeds")
    .select("id, user_id, import_mode, ics_url_encrypted, enabled")
    .eq("enabled", true);
  if (options?.userId) query = query.eq("user_id", options.userId);
  if (options?.feedId) query = query.eq("id", options.feedId);
  const feeds = await query;
  if (feeds.error) return { ok: false as const, synced: 0, errors: 1, skipped: "lecture flux" };
  await purgeBusyExternalEvents();

  const today = agendaTodayKey();
  const from = new Date(`${addCalendarDaysKey(today, -30)}T00:00:00.000Z`);
  const to = new Date(`${addCalendarDaysKey(today, 180)}T00:00:00.000Z`);
  let synced = 0;
  let errors = 0;

  for (const feed of (feeds.data ?? []) as FeedRow[]) {
    const url = decryptIcsUrl(feed.ics_url_encrypted);
    if (!url) {
      errors += 1;
      await db.from("agenda_external_feeds").update({ last_error: "Clé de chiffrement" }).eq("id", feed.id);
      continue;
    }
    const downloaded = await downloadIcs(url);
    if ("error" in downloaded) {
      errors += 1;
      await db.from("agenda_external_feeds").update({ last_error: downloaded.error.slice(0, 180) }).eq("id", feed.id);
      continue;
    }
    try {
      const mode = feed.import_mode === "full" ? "full" : "busy_only";
      if (mode === "busy_only") {
        await db.from("agenda_external_events").delete().eq("feed_id", feed.id);
        await db
          .from("agenda_external_feeds")
          .update({ last_synced_at: new Date().toISOString(), last_error: null })
          .eq("id", feed.id);
        synced += 1;
        continue;
      }
      const occurrences = parseIcsWindow(downloaded.text, { from, to }, mode).filter((item) => !isBusyIcsTitle(item.title));
      const records = occurrences.map((item) => ({
        feed_id: feed.id,
        external_uid: item.uid.slice(0, 500),
        starts_at: item.startsAt,
        ends_at: item.endsAt,
        all_day: item.allDay,
        title: item.title || null,
        location: [item.location, item.visioUrl].filter(Boolean).join(" · ") || null,
      }));
      const existing = await db
        .from("agenda_external_events")
        .select("id, external_uid, starts_at")
        .eq("feed_id", feed.id)
        .gte("starts_at", from.toISOString())
        .lt("starts_at", to.toISOString());
      const keep = new Set(records.map((row) => `${row.external_uid}|${row.starts_at}`));
      const toDelete = (existing.data ?? [])
        .filter((row) => !keep.has(`${row.external_uid}|${row.starts_at}`))
        .map((row) => row.id);
      if (toDelete.length) await db.from("agenda_external_events").delete().in("id", toDelete);
      if (records.length) {
        const written = await db.from("agenda_external_events").upsert(records, {
          onConflict: "feed_id,external_uid,starts_at",
        });
        if (written.error) {
          errors += 1;
          await db
            .from("agenda_external_feeds")
            .update({ last_error: "Enregistrement impossible" })
            .eq("id", feed.id);
          continue;
        }
      }
      await db
        .from("agenda_external_feeds")
        .update({
          last_synced_at: new Date().toISOString(),
          last_error: records.length ? null : "Aucun événement dans les 6 prochains mois",
        })
        .eq("id", feed.id);
      synced += 1;
    } catch {
      errors += 1;
      await db.from("agenda_external_feeds").update({ last_error: "Analyse iCal impossible" }).eq("id", feed.id);
    }
  }

  return { ok: true as const, synced, errors, feeds: (feeds.data ?? []).length };
}
