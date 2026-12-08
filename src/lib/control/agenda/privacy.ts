import type { AgendaEvent, AgendaEventType } from "@/lib/control/agenda/types";

type RawEvent = {
  id: string;
  title: string | null;
  type: string;
  starts_at: string;
  ends_at: string;
  all_day?: boolean | null;
  location_type?: string | null;
  location_label?: string | null;
  visio_url?: string | null;
  organization_id?: string | null;
  organization_name?: string | null;
  pipeline_deal_id?: string | null;
  contact_name?: string | null;
  contact_email?: string | null;
  contact_role?: string | null;
  objective?: string | null;
  needs?: string | null;
  next_step?: string | null;
  present_ids?: string[] | null;
  present_other?: string | null;
  notes?: string | null;
  report?: string | null;
  created_by: string;
  alert?: boolean | null;
  participantIds?: string[];
  organizationName?: string;
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function isCarePrivate(type: string | null | undefined) {
  return type === "care_prive";
}

/** Masque titre, notes, contact et lieu pour tout le monde sauf la créatrice. */
export function presentAgendaEvent(row: RawEvent, viewerId: string): AgendaEvent {
  const masked = isCarePrivate(row.type) && row.created_by !== viewerId;
  return {
    id: row.id,
    title: masked ? "Créneau privé" : text(row.title) || "Sans titre",
    type: (row.type as AgendaEventType) || "interne",
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    allDay: row.all_day === true,
    locationType: masked ? null : (row.location_type as AgendaEvent["locationType"]) ?? null,
    locationLabel: masked ? "" : text(row.location_label),
    visioUrl: masked ? "" : text(row.visio_url),
    organizationId: masked ? null : row.organization_id ?? null,
    organizationName: masked ? "" : text(row.organizationName) || text(row.organization_name),
    pipelineDealId: masked ? null : row.pipeline_deal_id ?? null,
    contactName: masked ? "" : text(row.contact_name),
    contactEmail: masked ? "" : text(row.contact_email),
    contactRole: masked ? "" : text(row.contact_role),
    objective: masked ? "" : text(row.objective),
    needs: masked ? "" : text(row.needs),
    nextStep: masked ? "" : text(row.next_step),
    presentIds: masked ? [] : [...new Set((row.present_ids ?? []).map((id) => String(id).trim()).filter(Boolean))],
    presentOther: masked ? "" : text(row.present_other),
    notes: masked ? "" : text(row.notes),
    report: masked ? "" : text(row.report),
    createdBy: row.created_by,
    participantIds: row.participantIds ?? [],
    alert: row.alert !== false,
    isPrivateMasked: masked,
  };
}

export function sanitizeCarePrivateWrite<T extends Record<string, unknown>>(input: T, type: string | null | undefined): T {
  if (!isCarePrivate(type)) return input;
  return {
    ...input,
    title: "Créneau privé",
    location_type: null,
    location_label: null,
    visio_url: null,
    organization_id: null,
    organization_name: null,
    pipeline_deal_id: null,
    contact_name: null,
    contact_email: null,
    contact_role: null,
    objective: null,
    needs: null,
    next_step: null,
    present_ids: [],
    present_other: null,
    notes: null,
    report: null,
  };
}

export function eventDisplayTitle(event: Pick<AgendaEvent, "title" | "type" | "isPrivateMasked" | "isExternal">) {
  if (event.isExternal) return event.title;
  if (event.type === "care_prive") return "Byound Care · Créneau privé";
  return event.title;
}
