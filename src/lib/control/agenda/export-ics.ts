import { addCalendarDaysKey } from "@/lib/control/staff-action-owner";
import { agendaTodayKey } from "@/lib/control/agenda/dates";
import { getServiceRoleClient } from "@/lib/supabase/server";

function icsEscape(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

function toIcsUtc(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function toIcsDate(dateKey: string) {
  return dateKey.replace(/-/g, "");
}

function fold(line: string) {
  if (line.length <= 75) return line;
  const chunks = [line.slice(0, 75)];
  let rest = line.slice(75);
  while (rest.length) {
    chunks.push(` ${rest.slice(0, 74)}`);
    rest = rest.slice(74);
  }
  return chunks.join("\r\n");
}

export async function buildMemberAgendaIcs(userId: string): Promise<string | null> {
  const db = getServiceRoleClient();
  if (!db) return null;
  const today = agendaTodayKey();
  const from = `${addCalendarDaysKey(today, -30)}T00:00:00.000Z`;
  const to = `${addCalendarDaysKey(today, 180)}T00:00:00.000Z`;

  const [parts, eventsRes, assignees, actionsRes] = await Promise.all([
    db.from("agenda_event_participants").select("event_id").eq("user_id", userId),
    db
      .from("agenda_events")
      .select("id, title, type, starts_at, ends_at, all_day, location_label, created_by")
      .lt("starts_at", to)
      .gt("ends_at", from),
    db.from("agenda_action_assignees").select("action_id").eq("user_id", userId),
    db
      .from("agenda_actions")
      .select("id, title, due_date, status")
      .eq("status", "a_faire")
      .gte("due_date", addCalendarDaysKey(today, -30))
      .lte("due_date", addCalendarDaysKey(today, 180)),
  ]);

  const mine = new Set((parts.data ?? []).map((row) => String(row.event_id)));
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Byound//Agenda equipe//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Byound — Agenda",
  ];

  for (const event of eventsRes.data ?? []) {
    if (!mine.has(event.id)) continue;
    if (event.type === "care_prive" && event.created_by !== userId) continue;
    const start = toIcsUtc(event.starts_at);
    const end = toIcsUtc(event.ends_at);
    if (!start || !end) continue;
    const title = event.type === "care_prive" ? "Créneau privé" : event.title || "Rendez-vous";
    lines.push(
      "BEGIN:VEVENT",
      `UID:byound-event-${event.id}@byound.fr`,
      `DTSTAMP:${toIcsUtc(new Date().toISOString())}`,
      event.all_day ? `DTSTART;VALUE=DATE:${toIcsDate(String(event.starts_at).slice(0, 10))}` : `DTSTART:${start}`,
      event.all_day ? `DTEND;VALUE=DATE:${toIcsDate(String(event.ends_at).slice(0, 10))}` : `DTEND:${end}`,
      `SUMMARY:${icsEscape(title)}`,
      event.location_label && event.type !== "care_prive" ? `LOCATION:${icsEscape(event.location_label)}` : "",
      "END:VEVENT",
    );
  }

  const assigned = new Set((assignees.data ?? []).map((row) => String(row.action_id)));
  for (const action of actionsRes.data ?? []) {
    if (!assigned.has(action.id) || !action.due_date) continue;
    const day = String(action.due_date).slice(0, 10).replace(/-/g, "");
    const next = addCalendarDaysKey(String(action.due_date).slice(0, 10), 1).replace(/-/g, "");
    lines.push(
      "BEGIN:VEVENT",
      `UID:byound-action-${action.id}@byound.fr`,
      `DTSTAMP:${toIcsUtc(new Date().toISOString())}`,
      `DTSTART;VALUE=DATE:${day}`,
      `DTEND;VALUE=DATE:${next}`,
      `SUMMARY:${icsEscape(`À faire : ${action.title}`)}`,
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return `${lines.filter(Boolean).map(fold).join("\r\n")}\r\n`;
}

export function subscriptionUrls(token: string, origin: string) {
  const https = `${origin.replace(/\/$/, "")}/api/agenda/feed/${token}.ics`;
  return { https, webcal: https.replace(/^https:/, "webcal:").replace(/^http:/, "webcal:") };
}
