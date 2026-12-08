import { isUuid, onlyUuids } from "@/lib/ids/uuid";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { AGENDA_EVENT_TYPES, AGENDA_LOCATION_TYPES } from "@/lib/control/agenda/types";
import { isCarePrivate, sanitizeCarePrivateWrite } from "@/lib/control/agenda/privacy";
import { parseToolActionId, setToolActionStatus } from "@/lib/control/agenda/tool-actions";
import { syncAgendaReportToCompanyFiles } from "@/lib/control/agenda/meeting-report-file";

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function uuidList(value: unknown) {
  if (!Array.isArray(value)) return [];
  return onlyUuids(value.map((item) => String(item)));
}

function orgIdOrNull(value: unknown) {
  const id = text(value);
  return isUuid(id) ? id : null;
}

async function resolveOrganizationId(
  db: NonNullable<ReturnType<typeof getServiceRoleClient>>,
  value: unknown,
) {
  const id = orgIdOrNull(value);
  if (!id) return null;
  const org = await db.from("organizations").select("id").eq("id", id).maybeSingle();
  if (org.data?.id) return String(org.data.id);
  const company = await db.from("companies").select("organization_id").eq("id", id).maybeSingle();
  return orgIdOrNull(company.data?.organization_id);
}

export function agendaWriteError(message: string | null | undefined) {
  const raw = String(message ?? "").trim();
  if (/invalid input syntax for type uuid|did not match the expected pattern/i.test(raw)) {
    return "Identifiant invalide.";
  }
  if (/foreign key|organization_id/i.test(raw)) {
    return "Organisation introuvable. Choisissez un compte client dans la liste, ou laissez le champ vide.";
  }
  return raw || "Enregistrement impossible";
}

function omitKeys<T extends Record<string, unknown>>(row: T, keys: string[]): T {
  const next = { ...row };
  for (const key of keys) delete next[key];
  return next;
}

const OPTIONAL_EVENT_COLUMNS = [
  [] as string[],
  ["pipeline_deal_id", "organization_name"],
  ["needs", "next_step", "present_ids", "present_other", "pipeline_deal_id", "organization_name"],
  ["needs", "next_step", "present_ids", "present_other", "contact_email", "alert", "pipeline_deal_id", "organization_name"],
  [
    "needs",
    "next_step",
    "present_ids",
    "present_other",
    "contact_email",
    "alert",
    "contact_name",
    "contact_role",
    "objective",
    "notes",
    "report",
    "location_type",
    "location_label",
    "visio_url",
    "organization_id",
    "pipeline_deal_id",
    "organization_name",
  ],
];

function isMissingColumnError(message: string | undefined) {
  return /column|schema cache|could not find/i.test(String(message ?? ""));
}

export async function upsertAgendaEvent(input: Record<string, unknown>, actorId: string, eventId?: string) {
  const db = getServiceRoleClient();
  if (!db) return { error: "Service indisponible", status: 503 as const };
  const type = text(input.type);
  if (!AGENDA_EVENT_TYPES.includes(type as (typeof AGENDA_EVENT_TYPES)[number])) {
    return { error: "Type de rendez-vous invalide", status: 400 as const };
  }
  const startsAt = text(input.startsAt || input.starts_at);
  const endsAt = text(input.endsAt || input.ends_at);
  if (!startsAt || !endsAt || new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
    return { error: "Horaires invalides", status: 400 as const };
  }
  let participants = uuidList(input.participantIds ?? input.participant_ids);
  if (isCarePrivate(type)) participants = [actorId];
  if (!participants.length) participants = [actorId];

  const locationType = text(input.locationType || input.location_type) || null;
  if (locationType && !AGENDA_LOCATION_TYPES.includes(locationType as (typeof AGENDA_LOCATION_TYPES)[number])) {
    return { error: "Lieu invalide", status: 400 as const };
  }

  const raw = {
    title: text(input.title) || "Sans titre",
    type,
    starts_at: startsAt,
    ends_at: endsAt,
    all_day: input.allDay === true || input.all_day === true,
    location_type: locationType,
    location_label: text(input.locationLabel || input.location_label) || null,
    visio_url: text(input.visioUrl || input.visio_url) || null,
    organization_id: await resolveOrganizationId(db, input.organizationId || input.organization_id),
    organization_name: text(input.organizationName || input.organization_name) || null,
    pipeline_deal_id: orgIdOrNull(input.pipelineDealId || input.pipeline_deal_id),
    contact_name: text(input.contactName || input.contact_name) || null,
    contact_email: text(input.contactEmail || input.contact_email).toLowerCase() || null,
    contact_role: text(input.contactRole || input.contact_role) || null,
    objective: text(input.objective) || null,
    needs: text(input.needs) || null,
    next_step: text(input.nextStep || input.next_step) || null,
    present_ids: uuidList(input.presentIds ?? input.present_ids),
    present_other: text(input.presentOther || input.present_other) || null,
    notes: text(input.notes) || null,
    report: text(input.report) || null,
    alert: input.alert !== false && input.alert !== "false",
    created_by: actorId,
  };
  const payload = sanitizeCarePrivateWrite(raw, type);

  if (eventId) {
    const existing = await db.from("agenda_events").select("id, created_by, type").eq("id", eventId).maybeSingle();
    if (existing.error || !existing.data) return { error: "Rendez-vous introuvable", status: 404 as const };
    if (existing.data.type === "care_prive" && existing.data.created_by !== actorId) {
      return { error: "Créneau privé", status: 403 as const };
    }
    const { created_by: _created, ...patch } = payload;
    let updated: { error: { message?: string } | null } = { error: { message: "Création impossible" } };
    for (const extra of OPTIONAL_EVENT_COLUMNS) {
      updated = await db.from("agenda_events").update(omitKeys(patch, extra)).eq("id", eventId);
      if (!updated.error || !isMissingColumnError(updated.error.message)) break;
    }
    if (updated.error) return { error: agendaWriteError(updated.error.message), status: 500 as const };
    await db.from("agenda_event_participants").delete().eq("event_id", eventId);
    if (participants.length) {
      const parts = await db
        .from("agenda_event_participants")
        .insert(participants.map((user_id) => ({ event_id: eventId, user_id })));
      if (parts.error) return { error: agendaWriteError(parts.error.message), status: 500 as const };
    }
    void syncAgendaReportToCompanyFiles(eventId, actorId);
    return { id: eventId, status: 200 as const };
  }

  let inserted: { data: { id: string } | null; error: { message?: string } | null } = {
    data: null,
    error: { message: "Création impossible" },
  };
  for (const extra of OPTIONAL_EVENT_COLUMNS) {
    inserted = await db.from("agenda_events").insert(omitKeys(payload, extra)).select("id").single();
    if (inserted.data) break;
    if (/foreign key|organization_id/i.test(inserted.error?.message ?? "")) {
      inserted = await db
        .from("agenda_events")
        .insert(omitKeys({ ...payload, organization_id: null }, extra))
        .select("id")
        .single();
      if (inserted.data) break;
    }
    if (!isMissingColumnError(inserted.error?.message)) break;
  }
  if (inserted.error || !inserted.data) {
    console.error("[agenda] insert", inserted.error?.message);
    return { error: agendaWriteError(inserted.error?.message ?? "Création impossible"), status: 500 as const };
  }
  const parts = await db
    .from("agenda_event_participants")
    .insert(participants.map((user_id) => ({ event_id: inserted.data.id, user_id })));
  if (parts.error) {
    await db.from("agenda_events").delete().eq("id", inserted.data.id);
    return { error: agendaWriteError(parts.error.message), status: 500 as const };
  }
  void syncAgendaReportToCompanyFiles(inserted.data.id, actorId);
  return { id: inserted.data.id, status: 201 as const };
}

export async function patchAgendaEventNotes(
  eventId: string,
  actorId: string,
  input: {
    notes?: string;
    report?: string;
    objective?: string;
    needs?: string;
    nextStep?: string;
    presentIds?: string[];
    presentOther?: string;
  },
) {
  const db = getServiceRoleClient();
  if (!db) return { error: "Service indisponible", status: 503 as const };
  const existing = await db.from("agenda_events").select("id, created_by, type").eq("id", eventId).maybeSingle();
  if (existing.error || !existing.data) return { error: "Rendez-vous introuvable", status: 404 as const };
  if (existing.data.type === "care_prive" && existing.data.created_by !== actorId) {
    return { error: "Créneau privé", status: 403 as const };
  }
  const patch: Record<string, string | string[] | null> = {};
  if (input.notes !== undefined) patch.notes = text(input.notes) || null;
  if (input.report !== undefined) patch.report = text(input.report) || null;
  if (input.objective !== undefined) patch.objective = text(input.objective) || null;
  if (input.needs !== undefined) patch.needs = text(input.needs) || null;
  if (input.nextStep !== undefined) patch.next_step = text(input.nextStep) || null;
  if (input.presentIds !== undefined) patch.present_ids = uuidList(input.presentIds);
  if (input.presentOther !== undefined) patch.present_other = text(input.presentOther) || null;
  if (!Object.keys(patch).length) return { id: eventId, status: 200 as const };
  let updated = await db.from("agenda_events").update(patch).eq("id", eventId);
  if (updated.error && /needs|next_step|present_ids|present_other/i.test(updated.error.message)) {
    const fallback: Record<string, string | null> = {};
    if (input.notes !== undefined) fallback.notes = text(input.notes) || null;
    if (input.report !== undefined) fallback.report = text(input.report) || null;
    if (input.objective !== undefined) fallback.objective = text(input.objective) || null;
    updated = await db.from("agenda_events").update(fallback).eq("id", eventId);
  }
  if (updated.error) return { error: updated.error.message, status: 500 as const };
  void syncAgendaReportToCompanyFiles(eventId, actorId);
  return { id: eventId, status: 200 as const };
}

export async function moveAgendaEvent(eventId: string, startsAt: string, endsAt: string, actorId: string) {
  const db = getServiceRoleClient();
  if (!db) return { error: "Service indisponible", status: 503 as const };
  const existing = await db.from("agenda_events").select("id, created_by, type").eq("id", eventId).maybeSingle();
  if (!existing.data) return { error: "Rendez-vous introuvable", status: 404 as const };
  if (existing.data.type === "care_prive" && existing.data.created_by !== actorId) {
    return { error: "Créneau privé", status: 403 as const };
  }
  if (!startsAt || !endsAt || new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
    return { error: "Horaires invalides", status: 400 as const };
  }
  const updated = await db.from("agenda_events").update({ starts_at: startsAt, ends_at: endsAt }).eq("id", eventId);
  if (updated.error) return { error: updated.error.message, status: 500 as const };
  return { id: eventId, status: 200 as const };
}

export async function deleteAgendaEvent(eventId: string, actorId: string) {
  const db = getServiceRoleClient();
  if (!db) return { error: "Service indisponible", status: 503 as const };
  const existing = await db.from("agenda_events").select("id, created_by, type").eq("id", eventId).maybeSingle();
  if (!existing.data) return { error: "Rendez-vous introuvable", status: 404 as const };
  if (existing.data.type === "care_prive" && existing.data.created_by !== actorId) {
    return { error: "Créneau privé", status: 403 as const };
  }
  const removed = await db.from("agenda_events").delete().eq("id", eventId);
  if (removed.error) return { error: removed.error.message, status: 500 as const };
  return { status: 200 as const };
}

export async function upsertAgendaAction(input: Record<string, unknown>, actorId: string, actionId?: string) {
  const db = getServiceRoleClient();
  if (!db) return { error: "Service indisponible", status: 503 as const };
  const title = text(input.title);
  if (!title) return { error: "Titre requis", status: 400 as const };
  let assignees = uuidList(input.assigneeIds ?? input.assignee_ids);
  if (!assignees.length) assignees = [actorId];
  const status = text(input.status) === "fait" ? "fait" : "a_faire";
  const payload = {
    title,
    with_label: text(input.withLabel || input.with_label) || null,
    organization_id: await resolveOrganizationId(db, input.organizationId || input.organization_id),
    channel_label: text(input.channelLabel || input.channel_label) || null,
    due_date: text(input.dueDate || input.due_date) || null,
    status,
    source_event_id: orgIdOrNull(input.sourceEventId || input.source_event_id),
    alert: input.alert !== false && input.alert !== "false",
    created_by: actorId,
    done_at: status === "fait" ? new Date().toISOString() : null,
  };
  if (actionId) {
    const { created_by: _c, ...patch } = payload;
    if (input.status === undefined) delete (patch as { done_at?: string | null }).done_at;
    const updated = await db.from("agenda_actions").update(patch).eq("id", actionId);
    if (updated.error) return { error: updated.error.message, status: 500 as const };
    if (input.assigneeIds || input.assignee_ids) {
      await db.from("agenda_action_assignees").delete().eq("action_id", actionId);
      if (assignees.length) {
        await db.from("agenda_action_assignees").insert(assignees.map((user_id) => ({ action_id: actionId, user_id })));
      }
    }
    return { id: actionId, status: 200 as const };
  }
  const inserted = await db.from("agenda_actions").insert(payload).select("id").single();
  if (inserted.error || !inserted.data) return { error: inserted.error?.message ?? "Création impossible", status: 500 as const };
  if (assignees.length) {
    await db.from("agenda_action_assignees").insert(assignees.map((user_id) => ({ action_id: inserted.data.id, user_id })));
  }
  return { id: inserted.data.id, status: 201 as const };
}

export async function setAgendaActionStatus(actionId: string, status: "a_faire" | "fait") {
  if (parseToolActionId(actionId)) return setToolActionStatus(actionId, status);
  const db = getServiceRoleClient();
  if (!db) return { error: "Service indisponible", status: 503 as const };
  const updated = await db
    .from("agenda_actions")
    .update({ status, done_at: status === "fait" ? new Date().toISOString() : null })
    .eq("id", actionId);
  if (updated.error) return { error: updated.error.message, status: 500 as const };
  return { status: 200 as const };
}
