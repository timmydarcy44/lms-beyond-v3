export const SESSION_DURATION_PRESETS = [30, 45, 50, 60, 90] as const;
export const BUFFER_PRESETS = [0, 5, 10, 15, 30] as const;

export function clampSessionDuration(value: unknown, fallback = 50) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  const snapped = Math.round(n / 5) * 5;
  return Math.min(240, Math.max(15, snapped));
}

export function clampBufferMin(value: unknown, fallback = 0) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(120, Math.max(0, n));
}

export type SplitSession = {
  startMin: number;
  endMin: number;
};

export type SessionSplitPreview = {
  sessions: SplitSession[];
  remainderMin: number;
  lastStartMin: number | null;
  lastEndMin: number | null;
};

function toMin(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToHm(total: number) {
  const clamped = Math.max(0, Math.min(24 * 60, total));
  const hours = Math.floor(clamped / 60) % 24;
  const mins = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function splitSessions(startMin: number, endMin: number, durationMin: number, bufferMin: number): SessionSplitPreview {
  const duration = clampSessionDuration(durationMin);
  const buffer = clampBufferMin(bufferMin);
  const sessions: SplitSession[] = [];
  let cursor = startMin;
  while (cursor + duration <= endMin) {
    sessions.push({ startMin: cursor, endMin: cursor + duration });
    cursor += duration + buffer;
  }
  const last = sessions[sessions.length - 1];
  const lastEnd = last?.endMin ?? startMin;
  return {
    sessions,
    remainderMin: Math.max(0, endMin - lastEnd),
    lastStartMin: last?.startMin ?? null,
    lastEndMin: last?.endMin ?? null,
  };
}

export function splitSessionsFromTimes(start: string, end: string, durationMin: number, bufferMin: number) {
  return splitSessions(toMin(start), toMin(end), durationMin, bufferMin);
}

export function occurrenceDates(startYmd: string, untilYmd: string, weekdays: number[]) {
  const dates: string[] = [];
  const selected = new Set(weekdays);
  const start = new Date(`${startYmd}T12:00:00`);
  const until = new Date(`${untilYmd}T12:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(until.getTime()) || until < start) return dates;
  for (let cursor = new Date(start); cursor <= until; cursor.setDate(cursor.getDate() + 1)) {
    if (selected.has(cursor.getDay())) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, "0");
      const d = String(cursor.getDate()).padStart(2, "0");
      dates.push(`${y}-${m}-${d}`);
    }
  }
  return dates;
}

export function maxWeeklyUntil(fromYmd: string) {
  const date = new Date(`${fromYmd}T12:00:00`);
  date.setMonth(date.getMonth() + 6);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysYmdLocal(ymd: string, days: number) {
  const date = new Date(`${ymd}T12:00:00`);
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
