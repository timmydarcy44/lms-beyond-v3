import { isJeromePicotEmail } from "@/lib/auth/jerome-picot";
import { CONTENTIN_EMAIL } from "@/lib/utils/contentin-theme";
import { EXTERNAL_BUSY_LABEL } from "@/lib/control/agenda/external";
import { AGENDA_COLORS, type AgendaEvent, type AgendaMember } from "@/lib/control/agenda/types";

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function defaultAgendaColor(email: string) {
  const value = email.trim().toLowerCase();
  if (isJeromePicotEmail(value)) return AGENDA_COLORS.jerome;
  if (value === CONTENTIN_EMAIL || value === "jessica.contentin@byound.fr" || value.includes("jessica")) {
    return AGENDA_COLORS.jessica;
  }
  if (value.includes("timmy")) return AGENDA_COLORS.timmy;
  return "#8F98B8";
}

export function memberFromProfile(row: {
  id: string;
  email?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  agenda_color?: string | null;
}): AgendaMember {
  const email = text(row.email).toLowerCase();
  const fullName =
    text(row.full_name) ||
    [text(row.first_name), text(row.last_name)].filter(Boolean).join(" ") ||
    email.split("@")[0] ||
    "Membre";
  const firstName = text(row.first_name) || fullName.split(/\s+/)[0] || "Membre";
  const parts = fullName.split(/[\s@.]+/).filter(Boolean);
  const initials = ((parts[0]?.[0] ?? "B") + (parts[1]?.[0] ?? "")).toUpperCase();
  const pinned = defaultAgendaColor(email);
  const known = pinned === AGENDA_COLORS.jerome || pinned === AGENDA_COLORS.jessica || pinned === AGENDA_COLORS.timmy;
  return {
    id: row.id,
    firstName,
    fullName,
    email,
    initials,
    color: known ? pinned : text(row.agenda_color) || pinned,
  };
}

/** Un flux ICS peut être branché sur le compte Timmy tout en étant l’agenda de Jessica. */
export function memberIdForExternalFeed(
  feed: { userId: string; label: string },
  members: AgendaMember[],
) {
  const label = text(feed.label).toLowerCase();
  if (label) {
    const byName = members.find(
      (member) =>
        member.firstName.toLowerCase() === label ||
        member.fullName.toLowerCase() === label ||
        member.fullName.toLowerCase().startsWith(`${label} `),
    );
    if (byName) return byName.id;
    if (/jessica|contentin/.test(label)) {
      const jessica = members.find((member) => defaultAgendaColor(member.email) === AGENDA_COLORS.jessica);
      if (jessica) return jessica.id;
    }
  }
  return feed.userId;
}

export function eventOwnerIds(event: Pick<AgendaEvent, "participantIds" | "createdBy" | "title" | "isExternal">) {
  const external = event.isExternal || (event.title ?? "").trim() === EXTERNAL_BUSY_LABEL;
  if (external) {
    const owner = event.createdBy || event.participantIds[0];
    return owner ? [owner] : [];
  }
  return event.participantIds.length ? event.participantIds : event.createdBy ? [event.createdBy] : [];
}

export function eventVisibleOnMembers(
  event: Pick<AgendaEvent, "participantIds" | "createdBy" | "title" | "isExternal">,
  selectedIds: string[],
) {
  if (!selectedIds.length) return false;
  return eventOwnerIds(event).some((id) => selectedIds.includes(id));
}

export function eventTint(
  event: Pick<AgendaEvent, "participantIds" | "createdBy" | "title" | "isExternal">,
  members: AgendaMember[],
) {
  const ids = eventOwnerIds(event);
  const colors = [...new Set(ids.map((id) => members.find((member) => member.id === id)?.color).filter(Boolean))] as string[];
  if (colors.length > 1) return AGENDA_COLORS.team;
  return colors[0] ?? AGENDA_COLORS.team;
}

export function eventFill(color: string, strong = false) {
  return `${color}${strong ? "55" : "33"}`;
}
