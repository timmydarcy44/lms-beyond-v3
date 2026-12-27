import {
  buildAvailableSlots,
  dropRuleSlotsFromOccupiedWindows,
  expandRuleWindows,
  mergeAgendaAlignedPublicSlots,
  parisCivilDate,
  subtractOccupiedIntervals,
  type CareRuleFormat,
  type CareSessionFormat,
} from "@/lib/care/available-slots";
import { ensureDefaultCareService } from "@/lib/care/ensure-profile";
import { fetchAllExpertSlotRows } from "@/lib/expert/expert-slots-query";
import { slotKindFromRule, slotStatusFromRule } from "@/lib/expert/space-model";
import { getServiceRoleClient } from "@/lib/supabase/server";

function asTime(value: unknown) {
  const text = String(value ?? "").slice(0, 5);
  return /^\d{2}:\d{2}$/.test(text) ? text : "09:00";
}

function asFormat(value: unknown): CareRuleFormat {
  return value === "cabinet" || value === "visio" || value === "both" ? value : "visio";
}

export async function loadAvailableCareSlots(input: {
  expertId: string;
  serviceId?: string | null;
  from: Date;
  to: Date;
}) {
  const db = getServiceRoleClient();
  if (!db) return [];
  const [services, rules, exceptions, bookings, occupiedSlots] = await Promise.all([
    db.from("care_services").select("id, duration_min, formats, active").eq("expert_id", input.expertId).eq("active", true),
    db.from("care_availability_rules").select("weekday, start_time, end_time, format").eq("expert_id", input.expertId),
    db.from("care_availability_exceptions").select("date, is_closed, start_time, end_time").eq("expert_id", input.expertId),
    db
      .from("care_bookings")
      .select("starts_at, ends_at")
      .eq("expert_id", input.expertId)
      .eq("status", "confirmed")
      .gte("ends_at", input.from.toISOString()),
    fetchAllExpertSlotRows(
      db,
      [input.expertId],
      "id,starts_at,ends_at,format,booking_id,parent_slot_id,recurrence_rule",
      { fromIso: input.from.toISOString(), toIso: input.to.toISOString() },
    ),
  ]);
  let catalog = services.data ?? [];
  if (!catalog.length) {
    await ensureDefaultCareService(db, input.expertId);
    const retried = await db
      .from("care_services")
      .select("id, duration_min, formats, active")
      .eq("expert_id", input.expertId)
      .eq("active", true);
    catalog = retried.data ?? [];
  }
  const service =
    catalog.find((row) => !input.serviceId || String(row.id) === input.serviceId) ?? catalog[0];
  const durationMin = Math.max(15, Number(service?.duration_min) || 60);
  const formats = (Array.isArray(service?.formats) ? service.formats : ["visio", "cabinet"]).filter(
    (item): item is CareSessionFormat => item === "cabinet" || item === "visio",
  );
  const slotRows = occupiedSlots.filter((row) => {
    const startsAt = new Date(String(row.starts_at));
    const endsAt = new Date(String(row.ends_at));
    return startsAt < input.to && endsAt > input.from;
  });
  const blocked = [
    ...(bookings.data ?? []).map((row) => ({
      startsAt: new Date(String(row.starts_at)),
      endsAt: new Date(String(row.ends_at)),
    })),
    ...slotRows
      .filter((row) => {
        const status = slotStatusFromRule(row.recurrence_rule);
        if (status?.startsWith("annule")) return false;
        if (row.booking_id) return true;
        const kind = slotKindFromRule(row.recurrence_rule);
        return kind === "rendez_vous" || kind === "formation" || kind === "indisponible";
      })
      .map((row) => ({
        startsAt: new Date(String(row.starts_at)),
        endsAt: new Date(String(row.ends_at)),
      })),
  ];
  const agendaOwnedDays = [
    ...new Set(
      slotRows
        .filter((row) => !String(slotStatusFromRule(row.recurrence_rule) ?? "").startsWith("annule"))
        .map((row) => parisCivilDate(new Date(String(row.starts_at)))),
    ),
  ];
  const mappedRules = (rules.data ?? []).map((row) => ({
    weekday: Number(row.weekday),
    startTime: asTime(row.start_time),
    endTime: asTime(row.end_time),
    format: asFormat(row.format),
  }));
  const fromRules = dropRuleSlotsFromOccupiedWindows(
    buildAvailableSlots({
      rules: mappedRules,
      exceptions: (exceptions.data ?? []).map((row) => ({
        date: String(row.date ?? "").slice(0, 10),
        isClosed: row.is_closed === true,
        startTime: row.start_time ? asTime(row.start_time) : null,
        endTime: row.end_time ? asTime(row.end_time) : null,
      })),
      bookings: blocked,
      serviceFormats: formats.length ? formats : ["visio"],
      durationMin,
      from: input.from,
      to: input.to,
      now: new Date(),
    }),
    expandRuleWindows(mappedRules, input.from, input.to),
    blocked,
  );
  const childParents = new Set(slotRows.map((row) => row.parent_slot_id).filter(Boolean).map(String));
  const sessionRows = slotRows.filter((row) => {
    if (row.booking_id) return false;
    const status = slotStatusFromRule(row.recurrence_rule);
    if (status?.startsWith("annule")) return false;
    if (slotKindFromRule(row.recurrence_rule) !== "disponible") return false;
    if (row.parent_slot_id) return true;
    return !childParents.has(String(row.id));
  });
  const fromSessions = subtractOccupiedIntervals(
    sessionRows.flatMap((row) => {
      const startsAt = new Date(String(row.starts_at));
      const endsAt = new Date(String(row.ends_at));
      const rowFormat = String(row.format ?? "");
      const wanted: CareSessionFormat[] =
        rowFormat === "both" ? ["visio", "cabinet"] : [rowFormat === "presentiel" || rowFormat === "cabinet" ? "cabinet" : "visio"];
      return wanted
        .filter((item) => formats.includes(item) || !formats.length)
        .map((format) => ({ startsAt, endsAt, format }));
    }),
    blocked,
  );
  return mergeAgendaAlignedPublicSlots({ fromSessions, fromRules, agendaOwnedDays });
}
