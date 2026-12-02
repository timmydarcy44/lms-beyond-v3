import { formatWhenRange } from "@/lib/control/agenda/dates";
import { formatAgendaLocation } from "@/lib/control/agenda/labels";
import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import { sendEmail } from "@/lib/email/resend-client";
import { getAgendaScheduledEmail, type AgendaScheduledKind } from "@/lib/emails/templates/agenda-scheduled";
import { canonicalStaffOwnerEmail } from "@/lib/control/staff-action-owner";
import { jeromePicotHiddenBcc } from "@/lib/auth/jerome-picot";
import { getServiceRoleClient } from "@/lib/supabase/server";

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function firstNameOf(value: string) {
  return value.split(/\s+/)[0] || value;
}

export async function notifyAgendaEventScheduled(input: {
  eventId: string;
  extraContactEmail?: string | null;
  skipEmails?: string[];
  kind?: AgendaScheduledKind;
}): Promise<{ sent: number; skipped?: string }> {
  const db = getServiceRoleClient();
  if (!db) return { sent: 0, skipped: "service indisponible" };
  let event = await db
    .from("agenda_events")
    .select(
      "id, title, type, starts_at, ends_at, all_day, location_type, location_label, visio_url, organization_id, contact_name, contact_email, created_by, alert",
    )
    .eq("id", input.eventId)
    .maybeSingle();
  if (event.error && /contact_email|alert/i.test(event.error.message)) {
    event = await db
      .from("agenda_events")
      .select("id, title, type, starts_at, ends_at, all_day, location_type, location_label, visio_url, organization_id, contact_name, created_by")
      .eq("id", input.eventId)
      .maybeSingle();
  }
  if (event.error || !event.data) return { sent: 0, skipped: "introuvable" };
  if (text(event.data.type) === "care_prive") return { sent: 0, skipped: "prive" };

  const parts = await db.from("agenda_event_participants").select("user_id").eq("event_id", input.eventId);
  const userIds = [...new Set((parts.data ?? []).map((row) => String(row.user_id)).filter(Boolean))];
  if (event.data.created_by) userIds.push(String(event.data.created_by));
  const profiles = userIds.length
    ? await db.from("profiles").select("id, email, first_name, full_name").in("id", [...new Set(userIds)])
    : { data: [] as Array<{ id: string; email: string | null; first_name: string | null; full_name: string | null }> };

  const skip = new Set((input.skipEmails ?? []).map((email) => email.trim().toLowerCase()).filter(Boolean));
  const recipients = new Map<string, string>();
  const participantNames: string[] = [];
  for (const profile of profiles.data ?? []) {
    const name = text(profile.full_name) || text(profile.first_name) || "Équipe";
    participantNames.push(firstNameOf(name));
    const email = canonicalStaffOwnerEmail(text(profile.email));
    if (!validEmail(email) || skip.has(email)) continue;
    recipients.set(email, firstNameOf(name));
  }

  const contactEmail = canonicalStaffOwnerEmail(text(input.extraContactEmail) || text(event.data.contact_email));
  if (validEmail(contactEmail) && !skip.has(contactEmail) && !recipients.has(contactEmail)) {
    recipients.set(contactEmail, firstNameOf(text(event.data.contact_name) || contactEmail.split("@")[0] || "Bonjour"));
  }
  if (!recipients.size) return { sent: 0, skipped: "aucun destinataire" };

  let organizationName = "";
  if (event.data.organization_id) {
    const org = await db.from("organizations").select("name").eq("id", event.data.organization_id).maybeSingle();
    organizationName = text(org.data?.name);
  }

  const whenLabel = formatWhenRange(String(event.data.starts_at), String(event.data.ends_at), event.data.all_day === true);
  const locationLabel = formatAgendaLocation(event.data);
  const title = text(event.data.title) || "Rendez-vous";
  const kind = input.kind ?? "programmed";
  let sent = 0;
  for (const [email, firstName] of recipients) {
    const mail = getAgendaScheduledEmail({
      kind,
      firstName,
      title,
      whenLabel,
      locationLabel,
      organizationName,
      contactName: text(event.data.contact_name),
      participantsLabel: [...new Set(participantNames)].join(", "),
      visioUrl: text(event.data.visio_url),
    });
    const result = await sendEmail({
      to: email,
      from: EDGE_COCKPIT_FROM,
      subject: mail.subject,
      html: mail.html,
      bcc: jeromePicotHiddenBcc(email),
      skipBcc: true,
      tags: { type: kind === "reminder" ? "agenda-event-reminder" : "agenda-event-scheduled" },
    });
    if (result.success) sent += 1;
  }
  return { sent };
}
