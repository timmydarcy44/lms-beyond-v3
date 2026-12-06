/**
 * Envoie les 4 e-mails Pulse (gabarit Revolut) à une adresse de test.
 *
 *   pnpm exec tsx scripts/send-pulse-email-previews.ts
 */
import path from "path";
import dotenv from "dotenv";

dotenv.config({ path: path.join(process.cwd(), ".env.local"), override: true });

const TO = (process.argv[2] || "timmydarcy44@gmail.com").trim().toLowerCase();

async function main() {
  if (!TO.includes("@")) throw new Error("Adresse invalide");
  if (!process.env.RESEND_API_KEY) throw new Error("RESEND_API_KEY manquant");

  const { createClient } = await import("@supabase/supabase-js");
  const { sendEmail } = await import("../src/lib/email/resend-client");
  const { EDGE_COCKPIT_FROM } = await import("../src/lib/email/edge-cockpit-from");
  const { getPulseDigestEmail, getPulseLaunchEmail, getPulseRemindEmail } = await import("../src/lib/emails/templates/pulse");
  const { createPulseMailCheckin, fridayExpiryIso } = await import("../src/lib/pulse/mail-checkin");
  const { pulseMondayOf } = await import("../src/lib/pulse/week");
  const { BYOUND_PUBLIC_ORIGIN } = await import("../src/lib/edge-site/byound-host");
  const { signPulseUnsubscribe } = await import("../src/lib/pulse/mail-token");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase manquant");
  const db = createClient(url, key, { auth: { persistSession: false } });

  const { data: profile } = await db.from("profiles").select("id, email").ilike("email", TO).maybeSingle();
  const userId = String((profile as { id?: string } | null)?.id || "");
  const week = pulseMondayOf();
  let checkin;
  try {
    if (!userId) throw new Error("no-user");
    checkin = await createPulseMailCheckin(db, {
      userId,
      week,
      expiresAt: fridayExpiryIso(week),
    });
  } catch {
    checkin = await createPulseMailCheckin(db, {
      userId: "00000000-0000-0000-0000-000000000001",
      week,
      expiresAt: fridayExpiryIso(week),
      persist: false,
    });
  }
  const space = `${BYOUND_PUBLIC_ORIGIN}/dashboard/salarie/pulse`;
  const href = `${BYOUND_PUBLIC_ORIGIN}/dashboard/entreprise/pulse`;

  const launch = getPulseLaunchEmail({
    firstName: "Timmy",
    href: space,
    faces: checkin.faces,
    scales: checkin.scales,
    formAction: checkin.formAction,
  });
  const remind = getPulseRemindEmail({
    firstName: "Timmy",
    faces: checkin.faces,
    scales: checkin.scales,
    formAction: checkin.formAction,
    spaceHref: space,
    unsubscribeHref: `${BYOUND_PUBLIC_ORIGIN}/api/pulse/unsubscribe?u=${userId}&sig=${signPulseUnsubscribe(userId)}`,
  });
  const digest = getPulseDigestEmail({
    weekLabel: "1er décembre",
    mood: "3,6",
    caption: "Plutôt bien",
    sentence: "Le climat est stable, mais la charge de travail pèse.",
    participation: "18/24 salariés",
    dimensions: [
      { label: "Énergie", value: "3,7", trend: "stable" },
      { label: "Charge de travail", value: "2,4", trend: "−0,6" },
      { label: "Ambiance d’équipe", value: "4,2", trend: "+0,2" },
      { label: "Reconnaissance", value: "3,3", trend: "stable" },
    ],
    watch: "Charge de travail en baisse depuis 3 semaines. Faites un point collectif sur les priorités.",
    href,
  });
  const shortDigest = getPulseDigestEmail({ href, insufficient: true, weekLabel: "1er décembre" });

  const jobs = [launch, remind, digest, shortDigest];
  const results = [];
  for (const job of jobs) {
    const sent = await sendEmail({
      to: TO,
      from: EDGE_COCKPIT_FROM,
      subject: job.subject,
      html: job.html,
      skipBcc: true,
      tags: { type: "pulse-preview" },
    });
    results.push({ subject: job.subject, success: sent.success, error: sent.error || null, messageId: sent.messageId || null });
  }
  console.log(JSON.stringify({ to: TO, results }, null, 2));
  if (results.some((row) => !row.success)) process.exit(1);
}

main().catch((error) => {
  console.error(String(error?.message || error));
  process.exit(1);
});
