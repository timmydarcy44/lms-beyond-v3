/**
 * Envoie l’exemple d’invitation agenda (style Revolut) à une adresse de test.
 *
 *   pnpm exec tsx scripts/send-agenda-invite-preview.ts
 *   pnpm exec tsx scripts/send-agenda-invite-preview.ts toi@example.com
 */
import path from "path";
import dotenv from "dotenv";

dotenv.config({ path: path.join(process.cwd(), ".env.local"), override: true });

const TO = (process.argv[2] || "timmydarcy44@gmail.com").trim().toLowerCase();

async function main() {
  if (!TO.includes("@")) throw new Error("Adresse de test invalide");
  if (!process.env.RESEND_API_KEY) throw new Error("RESEND_API_KEY manquant");

  const { sendEmail } = await import("../src/lib/email/resend-client");
  const { EDGE_COCKPIT_FROM } = await import("../src/lib/email/edge-cockpit-from");
  const { getAgendaInviteEmail } = await import("../src/lib/emails/templates/agenda-invite");
  const { buildInviteIcs } = await import("../src/lib/control/agenda/invite-ics");

  const mail = getAgendaInviteEmail({
    guestFirstName: "Timmy",
    hostName: "Jessica",
    title: "Point formation Byound",
    whenLabel: "ven. 4 déc. · 10:00 – 10:30",
    locationLabel: "Visio",
    message: "Voici un exemple d’invitation : un petit mot, le créneau, et le bouton pour accepter.",
    acceptUrl: "https://www.byound.fr/r/agenda/preview",
  });
  const ics = buildInviteIcs({
    eventId: "preview",
    title: "Point formation Byound",
    startsAt: "2026-12-04T09:00:00.000Z",
    endsAt: "2026-12-04T09:30:00.000Z",
    location: "Visio",
    description: "Exemple d’invitation Byound",
    organizerName: "Jessica",
    organizerEmail: "noreply@byound.fr",
    guestName: "Timmy",
    guestEmail: TO,
    method: "REQUEST",
  });
  const result = await sendEmail({
    to: TO,
    from: EDGE_COCKPIT_FROM,
    subject: `[Exemple] ${mail.subject}`,
    html: mail.html,
    skipBcc: true,
    attachments: [{ filename: "invite.ics", content: ics, contentEncoding: "utf8" }],
    tags: { type: "agenda-invite-preview" },
  });
  console.log(JSON.stringify({ to: TO, success: result.success, error: result.error || null, messageId: result.messageId || null }));
  if (!result.success) process.exit(1);
}

main().catch((error) => {
  console.error(String(error?.message || error));
  process.exit(1);
});
