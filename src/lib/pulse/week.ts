const TZ = "Europe/Paris";

function parisParts(date: Date) {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  const weekday = parts.weekday; // Mon, Tue...
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    weekday,
  };
}

const WEEKDAY_TO_OFFSET: Record<string, number> = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};

function ymd(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function addDays(year: number, month: number, day: number, delta: number) {
  const utc = Date.UTC(year, month - 1, day + delta);
  const d = new Date(utc);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

export function pulseMondayOf(date = new Date()): string {
  const p = parisParts(date);
  const offset = WEEKDAY_TO_OFFSET[p.weekday] ?? 0;
  const monday = addDays(p.year, p.month, p.day, -offset);
  return ymd(monday.year, monday.month, monday.day);
}

export function previousPulseMonday(weekMonday: string): string {
  const [y, m, d] = weekMonday.split("-").map(Number);
  const prev = addDays(y, m, d, -7);
  return ymd(prev.year, prev.month, prev.day);
}

export function formatPulseWeekLabel(weekMonday: string) {
  const [y, m, d] = weekMonday.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" }).format(date);
}

/** Lundi 00:00 → vendredi 23:59 Europe/Paris, semaine en cours. */
export function isPulseWindowOpen(date = new Date()): boolean {
  const p = parisParts(date);
  const offset = WEEKDAY_TO_OFFSET[p.weekday] ?? 0;
  if (offset > 4) return false;
  if (offset === 4 && p.hour >= 24) return false;
  return true;
}

export function pulseWindowState(date = new Date()) {
  const week = pulseMondayOf(date);
  const open = isPulseWindowOpen(date);
  const p = parisParts(date);
  return {
    week,
    open,
    year: p.year,
    monthIndex0: p.month - 1,
  };
}

export function lastClosedPulseWeek(date = new Date()): string {
  const current = pulseMondayOf(date);
  const p = parisParts(date);
  const offset = WEEKDAY_TO_OFFSET[p.weekday] ?? 0;
  // Avant lundi 00:00 already previous; from Saturday, current week is still "this" Monday
  // Closed week = previous Monday once Friday 23:59 has passed.
  if (offset <= 4) return previousPulseMonday(current);
  return current;
}

export function lastNMondays(fromMonday: string, n: number): string[] {
  const out: string[] = [];
  let cursor = fromMonday;
  for (let i = 0; i < n; i += 1) {
    out.push(cursor);
    cursor = previousPulseMonday(cursor);
  }
  return out;
}
