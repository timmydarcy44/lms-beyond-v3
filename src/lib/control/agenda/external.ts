import type { AgendaEvent } from "@/lib/control/agenda/types";
import { getServiceRoleClient } from "@/lib/supabase/server";

export type ExternalFeedRow = {
  id: string;
  user_id: string;
  label: string;
  import_mode: "busy_only" | "full";
  title?: string | null;
  location?: string | null;
  starts_at: string;
  ends_at: string;
  all_day?: boolean | null;
};

const BUSY_TITLE = /^(occup[ée]|occupe|occupied|busy|busy \(tentative\)|indisponible)$/i;
const BUSY_TITLES = ["Occupé", "Occupée", "occupe", "Occupe", "Busy", "BUSY", "busy", "Indisponible", "indisponible"];

export function isBusyIcsTitle(title: string | null | undefined) {
  return BUSY_TITLE.test((title ?? "").trim());
}

export function isBusyPlaceholder(event: Pick<AgendaEvent, "title" | "isExternal" | "isPrivateMasked">) {
  if (isBusyIcsTitle(event.title)) return true;
  return event.isExternal === true && event.isPrivateMasked === true;
}

export async function purgeBusyExternalEvents() {
  const db = getServiceRoleClient();
  if (!db) return;
  const feeds = await db.from("agenda_external_feeds").select("id, import_mode");
  const busyFeeds = (feeds.data ?? []).filter((row) => row.import_mode !== "full").map((row) => String(row.id));
  if (busyFeeds.length) await db.from("agenda_external_events").delete().in("feed_id", busyFeeds);
  await db.from("agenda_external_events").delete().in("title", BUSY_TITLES);
  await db.from("agenda_external_events").delete().is("title", null);
  await db.from("agenda_external_events").delete().eq("title", "");
}

export function presentExternalEvent(
  row: ExternalFeedRow & { eventId: string },
  viewerId: string,
): AgendaEvent {
  const owner = row.user_id === viewerId;
  const showDetails = owner && row.import_mode === "full";
  const locationRaw = showDetails ? (row.location ?? "").trim() : "";
  const visioMatch = locationRaw.match(/https?:\/\/[^\s]+/i);
  const visioUrl = visioMatch?.[0]?.replace(/[.,;)]+$/, "") ?? "";
  const locationLabel = visioUrl ? locationRaw.replace(visioUrl, "").replace(/\s*[·|]\s*$/, "").trim() : locationRaw;
  return {
    id: row.eventId,
    title: showDetails ? (row.title?.trim() || "Sans titre") : "Occupé",
    type: "interne",
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    allDay: row.all_day === true,
    locationType: visioUrl ? "visio" : locationLabel ? "sur_place" : null,
    locationLabel,
    visioUrl,
    organizationId: null,
    organizationName: "",
    contactName: "",
    contactEmail: "",
    contactRole: "",
    objective: "",
    needs: "",
    nextStep: "",
    presentIds: [],
    presentOther: "",
    notes: "",
    report: "",
    createdBy: row.user_id,
    participantIds: [row.user_id],
    alert: false,
    isPrivateMasked: !showDetails,
    isExternal: true,
    externalFeedLabel: row.label,
    readOnly: true,
  };
}

export function busyOnlyRecord(occurrence: { startsAt: string; endsAt: string; allDay: boolean; uid: string }) {
  return {
    external_uid: occurrence.uid.slice(0, 500),
    starts_at: occurrence.startsAt,
    ends_at: occurrence.endsAt,
    all_day: occurrence.allDay,
    title: null as string | null,
    location: null as string | null,
  };
}
