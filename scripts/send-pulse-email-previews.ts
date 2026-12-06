/**
 * Envoie les 4 e-mails Pulse (lancement salarié, rappel salarié, synthèse RH, RH insuffisant)
 * à une adresse de test.
 *
 *   pnpm exec tsx scripts/send-pulse-email-previews.ts
 *   pnpm exec tsx scripts/send-pulse-email-previews.ts toi+test@byound.fr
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
  const { render } = await import("@react-email/render");
  const { PulseLaunchEmail } = await import("../emails/pulse/PulseLaunchEmail");
  const { PulseRemindEmail } = await import("../emails/pulse/PulseRemindEmail");
  const { PulseDigestEmail } = await import("../emails/pulse/PulseDigestEmail");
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
  const from = "L’équipe Byound <noreply@byound.fr>";
  const space = `${BYOUND_PUBLIC_ORIGIN}/dashboard/salarie/pulse`;

  const launch = await render(
    PulseLaunchEmail({
      firstName: "Timmy",
      href: space,
      faces: checkin.faces,
      scales: checkin.scales,
      formAction: checkin.formAction,
    }),
  );
  const remind = await render(
    PulseRemindEmail({
      firstName: "Timmy",
      faces: checkin.faces,
      scales: checkin.scales,
      formAction: checkin.formAction,
      spaceHref: space,
      unsubscribeHref: `${BYOUND_PUBLIC_ORIGIN}/api/pulse/unsubscribe?u=${userId}&sig=${signPulseUnsubscribe(userId)}`,
    }),
  );
  const digest = await render(
    PulseDigestEmail({
      title: "Température globale 3,6/5 · participation 18/24",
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
      href: `${BYOUND_PUBLIC_ORIGIN}/dashboard/entreprise/pulse`,
    }),
  );
  const shortDigest = await render(
    PulseDigestEmail({
      title: "Pas assez de réponses",
      href: `${BYOUND_PUBLIC_ORIGIN}/dashboard/entreprise/pulse`,
      insufficient: true,
    }),
  );

  const jobs = [
    { subject: "Nouveau sur Byound : Pulse, ton point de la semaine en 30 secondes", html: launch },
    { subject: "Comment s’est passée ta semaine ?", html: remind },
    { subject: "Pulse · le climat de vos équipes, semaine du 1er décembre", html: digest },
    { subject: "Pulse · le climat de vos équipes, semaine du 1er décembre", html: shortDigest },
  ];

  const results = [];
  for (const job of jobs) {
    const sent = await sendEmail({ to: TO, from, subject: job.subject, html: job.html, skipBcc: true, tags: { type: "pulse-preview" } });
    results.push({ subject: job.subject, success: sent.success, error: sent.error || null, messageId: sent.messageId || null });
  }
  console.log(JSON.stringify({ to: TO, results }, null, 2));
  if (results.some((row) => !row.success)) process.exit(1);
}

main().catch((error) => {
  console.error(String(error?.message || error));
  process.exit(1);
});
