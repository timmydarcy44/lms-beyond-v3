import { unstable_cache } from "next/cache";
import { slotKindFromRule } from "@/lib/expert/space-model";
import { getServiceRoleClient } from "@/lib/supabase/server";

export type AvailabilityLevel = "disponible" | "quelques_jours" | "tres_peu" | "complet";

export type MonthAvailability = {
  year: number;
  month: number;
  label: string;
  level: AvailabilityLevel;
  levelLabel: string;
};

const LEVEL_LABEL: Record<AvailabilityLevel, string> = {
  disponible: "Disponible",
  quelques_jours: "Quelques jours",
  tres_peu: "Très peu",
  complet: "Complet",
};

function weekdayCount(year: number, month: number) {
  const last = new Date(year, month, 0).getDate();
  let count = 0;
  for (let day = 1; day <= last; day += 1) {
    const weekday = new Date(year, month - 1, day).getDay();
    if (weekday !== 0 && weekday !== 6) count += 1;
  }
  return count;
}

function occupiedKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function levelFromRatio(free: number, total: number): AvailabilityLevel {
  if (total <= 0) return "complet";
  const ratio = free / total;
  if (ratio >= 0.6) return "disponible";
  if (ratio >= 0.3) return "quelques_jours";
  if (ratio > 0) return "tres_peu";
  return "complet";
}

export function availabilityLevelLabel(level: AvailabilityLevel) {
  return LEVEL_LABEL[level];
}

async function loadMonthsUncached(expertId: string, nowIso: string): Promise<MonthAvailability[] | null> {
  const db = getServiceRoleClient();
  if (!db) return null;
  const now = new Date(nowIso);
  const from = new Date(now.getFullYear(), now.getMonth(), 1);
  const to = new Date(now.getFullYear(), now.getMonth() + 4, 1);
  const occupied = new Set<string>();

  const slots = await db
    .from("expert_slots")
    .select("starts_at,recurrence_rule,mission_id")
    .eq("expert_id", expertId)
    .gte("starts_at", from.toISOString())
    .lt("starts_at", to.toISOString());
  if (slots.error && !/does not exist|schema cache/i.test(slots.error.message ?? "")) {
    /* ignore */
  }
  for (const row of slots.data ?? []) {
    const kind = slotKindFromRule(row.recurrence_rule);
    const busy = kind === "indisponible" || kind === "rendez_vous" || kind === "formation" || Boolean(row.mission_id);
    if (!busy) continue;
    occupied.add(occupiedKey(new Date(String(row.starts_at))));
  }

  const dossiers = await db.from("formation_dossiers").select("session_id").eq("trainer_user_id", expertId);
  const sessionIds = [...new Set((dossiers.data ?? []).map((row) => String(row.session_id ?? "")).filter(Boolean))];
  if (sessionIds.length) {
    const formationSlots = await db
      .from("formation_slots")
      .select("slot_date,starts_at")
      .in("session_id", sessionIds)
      .gte("slot_date", from.toISOString().slice(0, 10))
      .lt("slot_date", to.toISOString().slice(0, 10));
    for (const row of formationSlots.data ?? []) {
      const day = String(row.slot_date ?? "").slice(0, 10);
      if (day) occupied.add(day);
      else if (row.starts_at) occupied.add(occupiedKey(new Date(String(row.starts_at))));
    }
  }

  const hasAgenda = (slots.data ?? []).length > 0 || occupied.size > 0;
  if (!hasAgenda) return null;

  const months: MonthAvailability[] = [];
  for (let offset = 0; offset < 4; offset += 1) {
    const cursor = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const year = cursor.getFullYear();
    const month = cursor.getMonth() + 1;
    const total = weekdayCount(year, month);
    let busyWeekdays = 0;
    const last = new Date(year, month, 0).getDate();
    for (let day = 1; day <= last; day += 1) {
      const date = new Date(year, month - 1, day);
      if (date.getDay() === 0 || date.getDay() === 6) continue;
      if (occupied.has(occupiedKey(date))) busyWeekdays += 1;
    }
    const free = Math.max(0, total - busyWeekdays);
    const level = levelFromRatio(free, total);
    months.push({
      year,
      month,
      label: cursor.toLocaleDateString("fr-FR", { month: "long" }),
      level,
      levelLabel: LEVEL_LABEL[level],
    });
  }
  return months;
}

export function loadPublicAvailability(expertId: string) {
  const now = new Date();
  const bucket = `${now.getUTCFullYear()}-${now.getUTCMonth()}-${now.getUTCDate()}-${now.getUTCHours()}`;
  return unstable_cache(
    async () => loadMonthsUncached(expertId, now.toISOString()),
    ["expert-public-availability", expertId, bucket],
    { revalidate: 3600 },
  )();
}
