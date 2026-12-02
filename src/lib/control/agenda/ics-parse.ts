import { expandRecurringEvent, sync as icalSync } from "node-ical";

export type ParsedIcsOccurrence = {
  uid: string;
  startsAt: string;
  endsAt: string;
  allDay: boolean;
  title: string;
  location: string;
  visioUrl: string;
};

function asIcsText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object" && "val" in value) return String((value as { val?: unknown }).val ?? "").trim();
  return "";
}

function firstHttpUrl(text: string) {
  const match = text.match(/https?:\/\/[^\s<>"']+/i);
  return match?.[0]?.replace(/[.,;)]+$/, "") ?? "";
}

const MAX_BYTES = 5 * 1024 * 1024;

function asDate(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return null;
}

function looksLikeCalendar(text: string) {
  return /BEGIN:VCALENDAR/i.test(text.replace(/^\uFEFF/, ""));
}

export function parseIcsWindow(
  icsBody: string,
  window: { from: Date; to: Date },
  mode: "busy_only" | "full",
): ParsedIcsOccurrence[] {
  const parsed = icalSync.parseICS(icsBody);
  const out: ParsedIcsOccurrence[] = [];

  const pushOccurrence = (
    uid: string,
    start: Date,
    end: Date,
    allDay: boolean,
    title: string,
    location: string,
    visioUrl: string,
  ) => {
    let ends = end;
    if (ends.getTime() <= start.getTime()) {
      ends = new Date(start.getTime() + (allDay ? 24 * 60 * 60 * 1000 : 30 * 60 * 1000));
    }
    if (ends <= window.from || start >= window.to) return;
    out.push({
      uid,
      startsAt: start.toISOString(),
      endsAt: ends.toISOString(),
      allDay,
      title: mode === "full" ? title : "",
      location: mode === "full" ? location : "",
      visioUrl: mode === "full" ? visioUrl : "",
    });
  };

  for (const value of Object.values(parsed)) {
    const row = value as {
      type?: string;
      start?: unknown;
      end?: unknown;
      uid?: string;
      summary?: unknown;
      location?: unknown;
      description?: unknown;
      url?: unknown;
      rrule?: unknown;
      datetype?: string;
    };
    if (!row || row.type !== "VEVENT") continue;
    const start = asDate(row.start);
    if (!start) continue;
    const end = asDate(row.end) ?? new Date(start.getTime() + 30 * 60 * 1000);
    const uid = String(row.uid ?? row.summary ?? "uid").trim().slice(0, 500) || "uid";
    const title = asIcsText(row.summary);
    const location = asIcsText(row.location);
    const visioUrl = firstHttpUrl(`${asIcsText(row.url)}\n${asIcsText(row.description)}\n${location}`);
    const allDay = row.datetype === "date" || Boolean((row.start as { dateOnly?: boolean } | undefined)?.dateOnly);

    if (row.rrule) {
      try {
        const instances = expandRecurringEvent(row as never, {
          from: window.from,
          to: window.to,
          excludeExdates: true,
        });
        for (const instance of instances) {
          const instanceStart = asDate(instance.start);
          const instanceEnd = asDate(instance.end);
          if (!instanceStart) continue;
          pushOccurrence(
            uid,
            instanceStart,
            instanceEnd ?? new Date(instanceStart.getTime() + (end.getTime() - start.getTime())),
            instance.isFullDay || allDay,
            title,
            location,
            visioUrl,
          );
        }
        continue;
      } catch {
        /* repli sur l’occurrence de base */
      }
    }
    pushOccurrence(uid, start, end, allDay, title, location, visioUrl);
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
      headers: {
        Accept: "text/calendar, text/plain, */*",
        "User-Agent": "Mozilla/5.0 (compatible; ByoundAgenda/1.0)",
      },
    });
    if (!response.ok) return { error: `HTTP ${response.status}` };
    const type = response.headers.get("content-type") ?? "";
    const length = Number(response.headers.get("content-length") ?? 0);
    if (length > MAX_BYTES) return { error: "Fichier trop volumineux" };
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > MAX_BYTES) return { error: "Fichier trop volumineux" };
    const text = buffer.toString("utf8");
    if (type.includes("text/html") || !looksLikeCalendar(text)) {
      return {
        error:
          "Ce n’est pas un fichier iCal. Pour Google : Paramètres → votre agenda → Intégrer l’agenda → Adresse secrète au format iCal (…/basic.ics).",
      };
    }
    return { text };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") return { error: "Délai dépassé" };
    return { error: "Téléchargement impossible" };
  } finally {
    clearTimeout(timer);
  }
}
