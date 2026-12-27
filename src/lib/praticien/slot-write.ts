import { revalidateTag } from "next/cache";
import { parisWallToUtc } from "@/lib/care/available-slots";
import { slotKindFromRule, slotsOverlap, type SlotFormat, type SlotKind } from "@/lib/expert/space-model";
import { occurrenceDates, splitSessionsFromTimes } from "@/lib/praticien/session-split";
import { getServiceRoleClient } from "@/lib/supabase/server";

export type PraticienSlotInput = {
  expertId: string;
  date: string;
  start: string;
  end: string;
  format: SlotFormat;
  kind: SlotKind;
  location: string;
  weekly: boolean;
  weekdays: number[];
  weeklyUntil: string;
  sessionDurationMin: number;
  bufferMin: number;
  parentId?: string | null;
};

type ExistingInterval = { startsAt: string; endsAt: string; id?: string; parentSlotId?: string | null; bookingId?: string | null };

function locationFor(format: SlotFormat, location: string) {
  if (format === "visio") return "Visio";
  return location.trim() || "Cabinet";
}

function sessionIso(day: string, startMin: number, endMin: number) {
  const hmStart = `${String(Math.floor(startMin / 60)).padStart(2, "0")}:${String(startMin % 60).padStart(2, "0")}`;
  const hmEnd = `${String(Math.floor(endMin / 60)).padStart(2, "0")}:${String(endMin % 60).padStart(2, "0")}`;
  return { startsAt: parisWallToUtc(day, hmStart).toISOString(), endsAt: parisWallToUtc(day, hmEnd).toISOString() };
}

export async function writePraticienAgendaSlot(input: PraticienSlotInput, extraOccupied: ExistingInterval[] = []) {
  const db = getServiceRoleClient();
  if (!db) return { ok: false as const, error: "Service indisponible" };
  const start = parisWallToUtc(input.date, input.start);
  const end = parisWallToUtc(input.date, input.end);
  if (end <= start) return { ok: false as const, error: "L'heure de fin doit être après le début." };

  const dates = input.weekly
    ? occurrenceDates(input.date, input.weeklyUntil, input.weekdays.length ? input.weekdays : [new Date(`${input.date}T12:00:00`).getDay()])
    : [input.date];
  if (!dates.length) return { ok: false as const, error: "Aucune date à enregistrer." };

  const preview = splitSessionsFromTimes(input.start, input.end, input.sessionDurationMin, input.bufferMin);
  if (input.kind === "disponible" && !preview.sessions.length) {
    return { ok: false as const, error: "Le créneau est plus court qu’une séance." };
  }

  const existingSlots = await db
    .from("expert_slots")
    .select("id,starts_at,ends_at,parent_slot_id,booking_id")
    .eq("expert_id", input.expertId);
  const bookings = await db
    .from("care_bookings")
    .select("id,starts_at,ends_at")
    .eq("expert_id", input.expertId)
    .in("status", ["confirmed", "completed"]);

  let reservedKeep: ExistingInterval[] = [];
  const skipIds = new Set<string>();
  if (input.parentId) {
    const family = (existingSlots.data ?? []).filter(
      (row) => String(row.id) === input.parentId || String(row.parent_slot_id) === input.parentId,
    );
    reservedKeep = family
      .filter((row) => row.booking_id && row.parent_slot_id)
      .map((row) => ({
        id: String(row.id),
        startsAt: String(row.starts_at),
        endsAt: String(row.ends_at),
        parentSlotId: String(row.parent_slot_id),
        bookingId: String(row.booking_id),
      }));
    for (const row of family) skipIds.add(String(row.id));
  }

  const occupied: ExistingInterval[] = [
    ...((existingSlots.data ?? []) as Array<Record<string, unknown>>)
      .filter((row) => !skipIds.has(String(row.id)) && row.parent_slot_id)
      .map((row) => ({
        startsAt: String(row.starts_at),
        endsAt: String(row.ends_at),
        id: String(row.id),
        parentSlotId: row.parent_slot_id ? String(row.parent_slot_id) : null,
        bookingId: row.booking_id ? String(row.booking_id) : null,
      })),
    ...((bookings.data ?? []) as Array<Record<string, unknown>>).map((row) => ({
      startsAt: String(row.starts_at),
      endsAt: String(row.ends_at),
      bookingId: String(row.id),
    })),
    ...extraOccupied.filter((item) => !item.id || !skipIds.has(item.id)),
    ...reservedKeep,
  ];

  const planned: Array<{ startsAt: string; endsAt: string }> = [];
  for (const day of dates) {
    if (input.kind === "indisponible") {
      planned.push({
        startsAt: parisWallToUtc(day, input.start).toISOString(),
        endsAt: parisWallToUtc(day, input.end).toISOString(),
      });
      continue;
    }
    for (const session of preview.sessions) planned.push(sessionIso(day, session.startMin, session.endMin));
  }

  const clash = planned.some((slot) =>
    occupied.some((existing) => {
      if (existing.bookingId && reservedKeep.some((keep) => keep.startsAt === slot.startsAt && keep.endsAt === slot.endsAt)) {
        return false;
      }
      return slotsOverlap(slot.startsAt, slot.endsAt, existing.startsAt, existing.endsAt);
    }),
  );
  if (clash) return { ok: false as const, error: "Ce créneau chevauche un créneau ou un rendez-vous existant." };

  if (input.parentId) {
    await db.from("expert_slots").delete().eq("expert_id", input.expertId).eq("parent_slot_id", input.parentId).is("booking_id", null);
    await db.from("expert_slots").update({
      starts_at: parisWallToUtc(input.date, input.start).toISOString(),
      ends_at: parisWallToUtc(input.date, input.end).toISOString(),
      format: input.format === "both" ? "both" : input.format === "presentiel" ? "presentiel" : "visio",
      location: locationFor(input.format, input.location),
      session_duration_min: input.sessionDurationMin,
      buffer_min: input.bufferMin,
    }).eq("id", input.parentId).eq("expert_id", input.expertId);
  }

  const location = locationFor(input.format, input.location);
  const kindRule = input.kind === "indisponible" ? "indisponible" : `disponible${input.weekly ? "|WEEKLY" : ""}`;
  const daysToInsert = input.parentId ? [input.date] : dates;

  for (const day of daysToInsert) {
    const windowStart = parisWallToUtc(day, input.start).toISOString();
    const windowEnd = parisWallToUtc(day, input.end).toISOString();
    let parentId = input.parentId ?? null;
    if (!parentId) {
      const parent = await db
        .from("expert_slots")
        .insert({
          expert_id: input.expertId,
          starts_at: windowStart,
          ends_at: windowEnd,
          format: input.format === "both" ? "both" : input.format === "presentiel" ? "presentiel" : "visio",
          location,
          mission_id: null,
          recurrence_rule: kindRule,
          session_duration_min: input.sessionDurationMin,
          buffer_min: input.bufferMin,
          weekly_until: input.weekly ? input.weeklyUntil : null,
          weekdays: input.weekly ? input.weekdays : [new Date(`${day}T12:00:00`).getDay()],
        })
        .select("id")
        .single();
      if (parent.error || !parent.data) {
        return { ok: false as const, error: parent.error?.message ?? "Créneau impossible à enregistrer." };
      }
      parentId = String(parent.data.id);
    }
    const parent = { data: { id: parentId } };
    if (input.kind !== "disponible") continue;
    const children = preview.sessions
      .filter((session) => {
        const iso = sessionIso(day, session.startMin, session.endMin);
        return !reservedKeep.some((keep) => keep.startsAt === iso.startsAt && keep.endsAt === iso.endsAt);
      })
      .map((session) => {
        const iso = sessionIso(day, session.startMin, session.endMin);
        return {
          expert_id: input.expertId,
          parent_slot_id: parent.data.id,
          starts_at: iso.startsAt,
          ends_at: iso.endsAt,
          format: input.format === "both" ? "both" : input.format === "presentiel" ? "presentiel" : "visio",
          location,
          mission_id: null,
          recurrence_rule: "disponible|SESSION",
          session_duration_min: input.sessionDurationMin,
          buffer_min: input.bufferMin,
        };
      });
    if (children.length) {
      const inserted = await db.from("expert_slots").insert(children);
      if (inserted.error) return { ok: false as const, error: inserted.error.message };
    }
  }

  revalidateTag("care-slots");
  return { ok: true as const, reservedCount: reservedKeep.length, sessionCount: input.kind === "disponible" ? preview.sessions.length * dates.length : dates.length };
}

export async function closePraticienOpenSlot(expertId: string, slotId: string) {
  const db = getServiceRoleClient();
  if (!db) return { ok: false as const, error: "Service indisponible" };
  const found = await db
    .from("expert_slots")
    .select("id,booking_id,parent_slot_id,recurrence_rule")
    .eq("id", slotId)
    .eq("expert_id", expertId)
    .maybeSingle();
  if (!found.data) return { ok: false as const, error: "Créneau introuvable." };
  if (found.data.booking_id) return { ok: false as const, error: "Ce créneau est déjà réservé." };
  const kind = slotKindFromRule(found.data.recurrence_rule);
  if (kind !== "disponible") return { ok: false as const, error: "Seuls les créneaux ouverts peuvent être fermés." };
  const parentId = found.data.parent_slot_id ? String(found.data.parent_slot_id) : null;
  await db.from("expert_slots").delete().eq("id", slotId).eq("expert_id", expertId).is("booking_id", null);
  if (parentId) {
    const siblings = await db.from("expert_slots").select("id").eq("parent_slot_id", parentId).eq("expert_id", expertId);
    if (!(siblings.data ?? []).length) {
      await db.from("expert_slots").delete().eq("id", parentId).eq("expert_id", expertId).is("booking_id", null);
    }
  } else {
    await db.from("expert_slots").delete().eq("parent_slot_id", slotId).eq("expert_id", expertId).is("booking_id", null);
  }
  revalidateTag("care-slots");
  return { ok: true as const };
}

export async function markPraticienSessionBooked(expertId: string, startsAt: string, bookingId: string) {
  const db = getServiceRoleClient();
  if (!db) return;
  await db
    .from("expert_slots")
    .update({ booking_id: bookingId })
    .eq("expert_id", expertId)
    .not("parent_slot_id", "is", null)
    .is("booking_id", null)
    .eq("starts_at", startsAt);
}
