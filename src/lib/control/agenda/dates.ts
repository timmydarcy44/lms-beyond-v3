import { addCalendarDaysKey } from "@/lib/control/staff-action-owner";
import { parisDateKey } from "@/lib/care/working-days";

export { parisDateKey };

const PARIS = "Europe/Paris";

export function agendaTodayKey(now = new Date()) {
  return parisDateKey(now.toISOString());
}

export function startOfWeekMonday(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const utc = Date.UTC(year, (month ?? 1) - 1, day ?? 1);
  const weekday = new Date(utc).getUTCDay();
  const delta = weekday === 0 ? -6 : 1 - weekday;
  return addCalendarDaysKey(dateKey, delta);
}

export function weekDayKeys(anchorKey: string, includeWeekend: boolean) {
  const monday = startOfWeekMonday(anchorKey);
  const count = includeWeekend ? 7 : 5;
  return Array.from({ length: count }, (_, index) => addCalendarDaysKey(monday, index));
}

export function monthGridKeys(anchorKey: string) {
  const [year, month] = anchorKey.split("-").map(Number);
  const first = `${year}-${String(month).padStart(2, "0")}-01`;
  const monday = startOfWeekMonday(first);
  return Array.from({ length: 42 }, (_, index) => addCalendarDaysKey(monday, index));
}

export function addMonthsKey(dateKey: string, months: number) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, (month ?? 1) - 1 + months, Math.min(day ?? 1, 28)));
  return date.toISOString().slice(0, 10);
}

export function formatPeriodLabel(keys: string[]) {
  if (!keys.length) return "";
  const first = new Date(`${keys[0]}T12:00:00`);
  const last = new Date(`${keys[keys.length - 1]}T12:00:00`);
  const sameMonth = first.getMonth() === last.getMonth() && first.getFullYear() === last.getFullYear();
  const left = first.toLocaleDateString("fr-FR", { day: "numeric", month: sameMonth ? undefined : "short" });
  const right = last.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  return `${left} – ${right}`;
}

export function formatDayHeading(dateKey: string) {
  const date = new Date(`${dateKey}T12:00:00`);
  return {
    weekday: date.toLocaleDateString("fr-FR", { weekday: "short" }),
    day: date.getDate(),
  };
}

export function formatWhenRange(startsAt: string, endsAt: string, allDay: boolean) {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const day = start.toLocaleDateString("fr-FR", {
    timeZone: PARIS,
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  if (allDay) return `${day} · journée`;
  const time = new Intl.DateTimeFormat("fr-FR", {
    timeZone: PARIS,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return `${day} · ${time.format(start)} – ${time.format(end)}`;
}

export function parisMinutes(iso: string) {
  const parts = new Intl.DateTimeFormat("fr-FR", {
    timeZone: PARIS,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  return hour * 60 + minute;
}

export function parisWallToUtcIso(dateKey: string, hours: number, minutes: number) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const wanted = Date.UTC(year, (month ?? 1) - 1, day ?? 1, hours, minutes);
  let utc = wanted;
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: PARIS,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  for (let i = 0; i < 4; i += 1) {
    const parts = Object.fromEntries(
      fmt
        .formatToParts(new Date(utc))
        .filter((part) => part.type !== "literal")
        .map((part) => [part.type, part.value]),
    );
    const got = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
    );
    const delta = wanted - got;
    if (delta === 0) break;
    utc += delta;
  }
  return new Date(utc).toISOString();
}

export function dueLabel(dueDate: string | null, todayKey: string) {
  if (!dueDate) return "";
  if (dueDate === todayKey) return "Aujourd’hui";
  if (dueDate === addCalendarDaysKey(todayKey, -1)) return "Hier";
  if (dueDate === addCalendarDaysKey(todayKey, 1)) return "Demain";
  const date = new Date(`${dueDate}T12:00:00`);
  return date.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
}

export function endOfWeekKey(anchorKey: string) {
  return addCalendarDaysKey(startOfWeekMonday(anchorKey), 6);
}
