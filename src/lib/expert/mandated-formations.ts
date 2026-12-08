import type { SupabaseClient } from "@supabase/supabase-js";

import type { ExpertMission, ExpertSlot, MissionStatus, SlotFormat } from "@/lib/expert/space-model";

export const MANDATED_MISSION_PREFIX = "fd-";

function tableMissing(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  return /does not exist|could not find the table|schema cache/i.test(error.message ?? "");
}

function asFormat(value: unknown): SlotFormat {
  const raw = String(value ?? "").toLowerCase();
  if (raw.includes("present") || raw === "presentiel" || raw === "hybride") return "presentiel";
  return "visio";
}

function durationLabel(startsAt: string, endsAt: string) {
  const minutes = Math.max(30, Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60000));
  if (minutes >= 60 && minutes % 60 === 0) return `${minutes / 60} h`;
  if (minutes >= 60) return `${Math.floor(minutes / 60)} h ${minutes % 60}`;
  return `${minutes} min`;
}

function sessionStatus(status: string | null | undefined): MissionStatus {
  const raw = String(status ?? "").toLowerCase();
  if (raw === "done" || raw === "terminee" || raw === "cloture") return "terminee";
  if (raw === "cancelled" || raw === "annule") return "annulee";
  if (raw === "draft" || raw === "qualification") return "acceptee";
  return "planifiee";
}

function fallbackRange(slotDate: string, dayPart: string | null) {
  const afternoon = dayPart === "apres_midi";
  const start = `${slotDate}T${afternoon ? "14:00:00" : "09:00:00"}`;
  const end = `${slotDate}T${afternoon ? "17:30:00" : "12:30:00"}`;
  return { start, end };
}

export function mandatedMissionId(dossierId: string) {
  return `${MANDATED_MISSION_PREFIX}${dossierId}`;
}

export function isMandatedMissionId(id: string) {
  return id.startsWith(MANDATED_MISSION_PREFIX);
}

export async function loadMandatedFormations(
  db: SupabaseClient,
  trainerIds: string[],
): Promise<{ missions: ExpertMission[]; slots: ExpertSlot[] }> {
  const ids = [...new Set(trainerIds.map(String).filter(Boolean))];
  if (!ids.length) return { missions: [], slots: [] };

  const dossierIds = new Set<string>();
  const trainers = await db.from("formation_dossier_trainers").select("dossier_id,user_id").in("user_id", ids);
  if (!tableMissing(trainers.error)) {
    for (const row of trainers.data ?? []) {
      if (row.dossier_id) dossierIds.add(String(row.dossier_id));
    }
  }

  const lead = await db
    .from("formation_dossiers")
    .select("id, organization_id, session_id, course_title, status, modality_presence, amount_ht_cents, trainer_user_id")
    .in("trainer_user_id", ids);
  if (!tableMissing(lead.error)) {
    for (const row of lead.data ?? []) dossierIds.add(String(row.id));
  }

  if (!dossierIds.size && tableMissing(lead.error) && tableMissing(trainers.error)) {
    return { missions: [], slots: [] };
  }

  if (!dossierIds.size) return { missions: [], slots: [] };

  const dossiersRes = await db
    .from("formation_dossiers")
    .select("id, organization_id, session_id, course_title, status, modality_presence, amount_ht_cents")
    .in("id", [...dossierIds]);
  const dossiers = tableMissing(dossiersRes.error) ? [] : (dossiersRes.data ?? []);
  if (!dossiers.length) return { missions: [], slots: [] };

  const orgIds = [...new Set(dossiers.map((row) => String(row.organization_id ?? "")).filter(Boolean))];
  const orgs = orgIds.length
    ? await db.from("organizations").select("id,name").in("id", orgIds)
    : { data: [] as Array<{ id: string; name?: string | null }>, error: null };
  const orgName = new Map((orgs.data ?? []).map((row) => [String(row.id), String(row.name ?? "").trim()]));

  const sessionIds = [...new Set(dossiers.map((row) => (row.session_id ? String(row.session_id) : "")).filter(Boolean))];
  const sessionsRes = sessionIds.length
    ? await db
        .from("formation_sessions")
        .select("id,title,location_label,modality_presence,status,visio_url")
        .in("id", sessionIds)
    : { data: [] as Array<Record<string, unknown>>, error: null };
  const sessionById = new Map(
    (tableMissing(sessionsRes.error) ? [] : (sessionsRes.data ?? [])).map((row) => [String(row.id), row as Record<string, unknown>]),
  );

  const slotsRes = sessionIds.length
    ? await db
        .from("formation_slots")
        .select("id,session_id,slot_date,day_part,starts_at,ends_at")
        .in("session_id", sessionIds)
        .order("starts_at", { ascending: true })
    : { data: [] as Array<Record<string, unknown>>, error: null };
  const slotsBySession = new Map<string, Array<Record<string, unknown>>>();
  if (!tableMissing(slotsRes.error)) {
    for (const row of slotsRes.data ?? []) {
      const key = String(row.session_id);
      const list = slotsBySession.get(key) ?? [];
      list.push(row as Record<string, unknown>);
      slotsBySession.set(key, list);
    }
  }

  const missions: ExpertMission[] = [];
  const slots: ExpertSlot[] = [];

  for (const dossier of dossiers) {
    const dossierId = String(dossier.id);
    const session = dossier.session_id ? sessionById.get(String(dossier.session_id)) : undefined;
    const sessionStatusRaw = String(session?.status ?? dossier.status ?? "");
    const status = sessionStatus(sessionStatusRaw);
    if (status === "annulee") continue;

    const format = asFormat(session?.modality_presence ?? dossier.modality_presence);
    const location =
      String(session?.location_label ?? "").trim() || (format === "visio" ? "Visio" : "Sur site");
    const title =
      String(session?.title ?? dossier.course_title ?? "").trim() || "Formation mandatée";
    const client = orgName.get(String(dossier.organization_id ?? "")) || "Client Byound";
    const visioUrl = typeof session?.visio_url === "string" ? session.visio_url : null;
    const sessionSlots = dossier.session_id ? (slotsBySession.get(String(dossier.session_id)) ?? []) : [];

    let startsAt = new Date().toISOString();
    let endsAt = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
    if (sessionSlots[0]) {
      const first = sessionSlots[0];
      const last = sessionSlots[sessionSlots.length - 1];
      const firstRange = first.starts_at
        ? { start: String(first.starts_at), end: String(first.ends_at ?? first.starts_at) }
        : fallbackRange(String(first.slot_date ?? ""), first.day_part ? String(first.day_part) : null);
      const lastRange = last.ends_at
        ? { end: String(last.ends_at) }
        : last.starts_at
          ? { end: String(last.starts_at) }
          : fallbackRange(String(last.slot_date ?? ""), last.day_part ? String(last.day_part) : null);
      startsAt = firstRange.start;
      endsAt = lastRange.end;
    }

    const missionId = mandatedMissionId(dossierId);
    missions.push({
      id: missionId,
      title,
      client,
      startsAt,
      endsAt,
      format,
      location,
      durationLabel: durationLabel(startsAt, endsAt),
      amountCents: 0,
      status,
      billing: "none",
      paidAt: null,
      visioUrl,
    });

    for (const slot of sessionSlots) {
      const range = slot.starts_at
        ? {
            start: String(slot.starts_at),
            end: String(slot.ends_at || slot.starts_at),
          }
        : fallbackRange(String(slot.slot_date ?? ""), slot.day_part ? String(slot.day_part) : null);
      const end = new Date(range.end).getTime() <= new Date(range.start).getTime()
        ? new Date(new Date(range.start).getTime() + 3 * 60 * 60 * 1000).toISOString()
        : range.end;
      slots.push({
        id: `fs-${slot.id}`,
        startsAt: range.start,
        endsAt: end,
        format,
        kind: "formation",
        location,
        missionId,
        title,
        client,
      });
    }
  }

  missions.sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
  return { missions, slots };
}
