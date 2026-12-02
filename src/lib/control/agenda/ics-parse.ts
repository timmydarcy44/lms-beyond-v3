import { sync as icalSync } from "node-ical";

export type ParsedIcsOccurrence = {
  uid: string;
  startsAt: string;
  endsAt: string;
  allDay: boolean;
  title: string;
  location: string;
};

const MAX_BYTES = 5 * 1024 * 1024;

function isAllDay(event: { datetype?: string; start?: Date }): boolean {
  return event.datetype === "date" || Boolean((event.start as { dateOnly?: boolean } | undefined)?.dateOnly);
}

function exdateTimes(event: { exdate?: Record<string, Date> }): Set<number> {
  const set = new Set<number>();
  if (!event.exdate) return set;
  for (const value of Object.values(event.exdate)) {
    const time = new Date(value).getTime();
    if (!Number.isNaN(time)) set.add(time);
  }
  return set;
}

export function parseIcsWindow(
  icsText: string,
  window: { from: Date; to: Date },
  mode: "busy_only" | "full",
): ParsedIcsOccurrence[] {
  const parsed = icalSync.parseICS(icsText);
  const out: ParsedIcsOccurrence[] = [];
  for (const value of Object.values(parsed)) {
    if (!value || (value as { type?: string }).type !== "VEVENT") continue;
    const event = value as {
      start?: Date;
      end?: Date;
      uid?: string;
      summary?: string;
      location?: string;
      rrule?: { between: (from: Date, to: Date, inc: boolean) => Date[] };
      exdate?: Record<string, Date>;
      datetype?: string;
    };
    if (!event.start) continue;
    const uid = String(event.uid ?? event.summary ?? "").trim() || "uid";
    const startMs = event.start.getTime();
    const endMs = event.end ? event.end.getTime() : startMs + 30 * 60 * 1000;
    const duration = Math.max(60_000, endMs - startMs);
    const allDay = isAllDay(event);
    const title = mode === "full" ? String(event.summary ?? "").trim() : "";
    const location = mode === "full" ? String(event.location ?? "").trim() : "";
    const push = (start: Date) => {
      const ends = new Date(start.getTime() + duration);
      if (ends <= window.from || start >= window.to) return;
      out.push({
        uid,
        startsAt: start.toISOString(),
        endsAt: ends.toISOString(),
        allDay,
        title,
        location,
      });
    };
    if (event.rrule) {
      const dates = event.rrule.between(window.from, window.to, true);
      const excluded = exdateTimes(event);
      for (const date of dates) {
        if (excluded.has(date.getTime())) continue;
        push(date);
      }
    } else {
      push(event.start);
    }
  }
  return out;
}

export async function downloadIcs(url: string): Promise<{ text: string } | { error: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { Accept: "text/calendar, text/plain, */*" },
    });
    if (!response.ok) return { error: `HTTP ${response.status}` };
    const length = Number(response.headers.get("content-length") ?? 0);
    if (length > MAX_BYTES) return { error: "Fichier trop volumineux" };
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > MAX_BYTES) return { error: "Fichier trop volumineux" };
    return { text: buffer.toString("utf8") };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") return { error: "Délai dépassé" };
    return { error: "Téléchargement impossible" };
  } finally {
    clearTimeout(timer);
  }
}
