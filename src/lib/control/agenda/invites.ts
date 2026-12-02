import { hashFeedToken, newFeedToken } from "@/lib/control/agenda/ics-crypto";
import { formatWhenRange } from "@/lib/control/agenda/dates";
import { buildInviteIcs } from "@/lib/control/agenda/invite-ics";
import { jeromePicotHiddenBcc } from "@/lib/auth/jerome-picot";
import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import { sendEmail } from "@/lib/email/resend-client";
import { getAgendaInviteAcceptedEmail, getAgendaInviteEmail } from "@/lib/emails/templates/agenda-invite";
import { getServiceRoleClient } from "@/lib/supabase/server";

const APP = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "https://www.byound.fr";

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function firstName(value: string) {
  return value.split(/\s+/)[0] || value;
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function sendAgendaEventInvite(input: {
  eventId: string;
  actorId: string;
  guestEmail: string;
  guestName?: string;
  guestRole?: string;
  organizationId?: string | null;
  message?: string | null;
}) {
  const email = text(input.guestEmail).toLowerCase();
  if (!validEmail(email)) return { error: "E-mail du contact invalide", status: 400 as const };
  const db = getServiceRoleClient();
  if (!db) return { error: "Service indisponible", status: 503 as const };
  const event = await db
    .from("agenda_events")
    .select("id, title, type, starts_at, ends_at, all_day, location_label, visio_url, created_by")
    .eq("id", input.eventId)
    .maybeSingle();
  if (event.error || !event.data) return { error: "Rendez-vous introuvable", status: 404 as const };
  if (event.data.type === "care_prive") return { error: "Pas d’invitation sur un créneau privé", status: 400 as const };

  const host = await db.from("profiles").select("email, first_name, full_name").eq("id", input.actorId).maybeSingle();
  const hostEmail = text(host.data?.email).toLowerCase() || "noreply@byound.fr";
  const hostName = text(host.data?.full_name) || text(host.data?.first_name) || "Byound";
  const guestName = text(input.guestName) || email.split("@")[0];
  const token = newFeedToken();
  const inserted = await db
    .from("agenda_event_invites")
    .insert({
      event_id: input.eventId,
      token_hash: hashFeedToken(token),
      guest_email: email,
      guest_name: guestName,
      guest_role: text(input.guestRole) || null,
      organization_id: text(input.organizationId) || null,
      message: text(input.message) || null,
      created_by: input.actorId,
    })
    .select("id")
    .single();
  if (inserted.error) return { error: inserted.error.message, status: 500 as const };

  const whenLabel = formatWhenRange(String(event.data.starts_at), String(event.data.ends_at), event.data.all_day === true);
  const locationLabel = text(event.data.visio_url) || text(event.data.location_label) || "À préciser";
  const acceptUrl = `${APP}/r/agenda/${token}`;
  const mail = getAgendaInviteEmail({
    guestFirstName: firstName(guestName),
    hostName: firstName(hostName),
    title: text(event.data.title) || "Rendez-vous",
    whenLabel,
    locationLabel,
    message: text(input.message),
    acceptUrl,
  });
  const ics = buildInviteIcs({
    eventId: input.eventId,
    title: text(event.data.title) || "Rendez-vous",
    startsAt: String(event.data.starts_at),
    endsAt: String(event.data.ends_at),
    allDay: event.data.all_day === true,
    location: locationLabel,
    description: text(input.message),
    organizerName: hostName,
    organizerEmail: hostEmail,
    guestName,
    guestEmail: email,
    method: "REQUEST",
  });
  const sent = await sendEmail({
    to: email,
    from: EDGE_COCKPIT_FROM,
    replyTo: hostEmail.includes("@") ? hostEmail : undefined,
    subject: mail.subject,
    html: mail.html,
    skipBcc: true,
    bcc: jeromePicotHiddenBcc(email),
    headers: {
      "Content-Class": "urn:content-classes:calendarmessage",
    },
    attachments: [{ filename: "invite.ics", content: ics, contentEncoding: "utf8" }],
    tags: { type: "agenda-invite" },
  });
  if (!sent.success) return { error: sent.error || "Envoi impossible", status: 502 as const };
  return { ok: true as const, id: inserted.data.id };
}

export async function loadAgendaInviteByToken(token: string) {
  const db = getServiceRoleClient();
  if (!db) return null;
  const hashed = hashFeedToken(token);
  const invite = await db
    .from("agenda_event_invites")
    .select("id, event_id, guest_email, guest_name, message, status, created_by")
    .eq("token_hash", hashed)
    .maybeSingle();
  if (invite.error || !invite.data) return null;
  const event = await db
    .from("agenda_events")
    .select("id, title, starts_at, ends_at, all_day, location_label, visio_url")
    .eq("id", invite.data.event_id)
    .maybeSingle();
  if (!event.data) return null;
  return { invite: invite.data, event: event.data };
}

export async function respondAgendaInvite(token: string, status: "accepted" | "declined") {
  const loaded = await loadAgendaInviteByToken(token);
  if (!loaded) return { error: "Invitation introuvable", status: 404 as const };
  if (loaded.invite.status !== "pending") {
    return { error: "Cette invitation a déjà une réponse", status: 409 as const, already: loaded.invite.status };
  }
  const db = getServiceRoleClient();
  if (!db) return { error: "Service indisponible", status: 503 as const };
  const updated = await db
    .from("agenda_event_invites")
    .update({ status, responded_at: new Date().toISOString() })
    .eq("id", loaded.invite.id);
  if (updated.error) return { error: updated.error.message, status: 500 as const };

  if (status === "accepted") {
    const host = await db.from("profiles").select("email, first_name, full_name").eq("id", loaded.invite.created_by).maybeSingle();
    const hostEmail = text(host.data?.email);
    if (validEmail(hostEmail)) {
      const mail = getAgendaInviteAcceptedEmail({
        hostFirstName: firstName(text(host.data?.first_name) || text(host.data?.full_name)),
        guestName: text(loaded.invite.guest_name) || loaded.invite.guest_email,
        title: text(loaded.event.title) || "Rendez-vous",
        whenLabel: formatWhenRange(String(loaded.event.starts_at), String(loaded.event.ends_at), loaded.event.all_day === true),
      });
      await sendEmail({
        to: hostEmail,
        from: EDGE_COCKPIT_FROM,
        subject: mail.subject,
        html: mail.html,
        skipBcc: true,
        bcc: jeromePicotHiddenBcc(hostEmail),
        tags: { type: "agenda-invite-accepted" },
      });
    }
  }
  return { ok: true as const, status };
}
