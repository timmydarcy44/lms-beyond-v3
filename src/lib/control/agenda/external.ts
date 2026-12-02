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

export function presentExternalEvent(
  row: ExternalFeedRow & { eventId: string },
  viewerId: string,
): AgendaEvent {
  const owner = row.user_id === viewerId;
  const showDetails = owner && row.import_mode === "full";
  return {
    id: row.eventId,
    title: showDetails ? (row.title?.trim() || "Occupé") : "Occupé",
    type: "interne",
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    allDay: row.all_day === true,
    locationType: null,
    locationLabel: showDetails ? (row.location ?? "").trim() : "",
    visioUrl: "",
    organizationId: null,
    organizationName: "",
    contactName: "",
    contactRole: "",
    objective: "",
    notes: "",
    report: "",
    createdBy: row.user_id,
    participantIds: [row.user_id],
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
