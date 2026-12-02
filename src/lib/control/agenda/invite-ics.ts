function icsEscape(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

function toIcsUtc(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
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

export function agendaEventUid(eventId: string) {
  return `byound-event-${eventId}@byound.fr`;
}

export function buildInviteIcs(input: {
  eventId: string;
  title: string;
  startsAt: string;
  endsAt: string;
  allDay?: boolean;
  location?: string;
  description?: string;
  organizerName: string;
  organizerEmail: string;
  guestName: string;
  guestEmail: string;
  method: "REQUEST" | "CANCEL" | "PUBLISH";
}): string {
  const uid = agendaEventUid(input.eventId);
  const stamp = toIcsUtc(new Date().toISOString());
  const start = toIcsUtc(input.startsAt);
  const end = toIcsUtc(input.endsAt);
  const partstat = input.method === "CANCEL" ? "DECLINED" : "NEEDS-ACTION";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Byound//Agenda//FR",
    "CALSCALE:GREGORIAN",
    `METHOD:${input.method}`,
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    input.allDay ? `DTSTART;VALUE=DATE:${input.startsAt.slice(0, 10).replace(/-/g, "")}` : `DTSTART:${start}`,
    input.allDay ? `DTEND;VALUE=DATE:${input.endsAt.slice(0, 10).replace(/-/g, "")}` : `DTEND:${end}`,
    `SUMMARY:${icsEscape(input.title)}`,
    input.location ? `LOCATION:${icsEscape(input.location)}` : "",
    input.description ? `DESCRIPTION:${icsEscape(input.description)}` : "",
    `ORGANIZER;CN=${icsEscape(input.organizerName)}:mailto:${input.organizerEmail}`,
    `ATTENDEE;CN=${icsEscape(input.guestName)};RSVP=TRUE;PARTSTAT=${partstat}:mailto:${input.guestEmail}`,
    "STATUS:CONFIRMED",
    "SEQUENCE:0",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

export function googleTemplateUrl(input: { title: string; startsAt: string; endsAt: string; location?: string; details?: string }) {
  const start = toIcsUtc(input.startsAt);
  const end = toIcsUtc(input.endsAt);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: input.title,
    dates: `${start}/${end}`,
  });
  if (input.location) params.set("location", input.location);
  if (input.details) params.set("details", input.details);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
