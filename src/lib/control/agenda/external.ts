import type { AgendaEvent } from "@/lib/control/agenda/types";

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
export const BUSY_ICS_TITLES = ["Occupé", "Occupée", "occupe", "Occupe", "Busy", "BUSY", "busy", "Indisponible", "indisponible"];
/** Libellé des plages sans détail — volontairement hors de BUSY_ICS_TITLES pour rester visibles. */
export const EXTERNAL_BUSY_LABEL = "Hors Byound";

export function isBusyIcsTitle(title: string | null | undefined) {
  return BUSY_TITLE.test((title ?? "").trim());
}

export function isBusyPlaceholder(event: Pick<AgendaEvent, "title" | "isExternal" | "isPrivateMasked">) {
  if ((event.title ?? "").trim() === EXTERNAL_BUSY_LABEL) return false;
  return isBusyIcsTitle(event.title);
}

export function presentExternalEvent(
  row: ExternalFeedRow & { eventId: string },
  _viewerId: string,
): AgendaEvent {
  const showDetails = row.import_mode === "full";
  const locationRaw = showDetails ? (row.location ?? "").trim() : "";
  const visioMatch = locationRaw.match(/https?:\/\/[^\s]+/i);
  const visioUrl = visioMatch?.[0]?.replace(/[.,;)]+$/, "") ?? "";
  const locationLabel = visioUrl ? locationRaw.replace(visioUrl, "").replace(/\s*[·|]\s*$/, "").trim() : locationRaw;
  return {
    id: row.eventId,
    title: showDetails ? (row.title?.trim() || "Sans titre") : EXTERNAL_BUSY_LABEL,
    type: "interne",
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    allDay: row.all_day === true,
    locationType: visioUrl ? "visio" : locationLabel ? "sur_place" : null,
    locationLabel,
    visioUrl,
    organizationId: null,
    organizationName: "",
    pipelineDealId: null,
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
