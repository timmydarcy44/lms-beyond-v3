import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import { sendEmail } from "@/lib/email/resend-client";
import { getPulseDigestEmail, getPulseLaunchEmail, getPulseRemindEmail } from "@/lib/emails/templates/pulse";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import { createPulseMailCheckin, fridayExpiryIso } from "@/lib/pulse/mail-checkin";
import { signPulseUnsubscribe } from "@/lib/pulse/mail-token";
import { pulseMondayOf } from "@/lib/pulse/week";
import type { SupabaseClient } from "@supabase/supabase-js";

const LAUNCH_WEEK = "1970-01-01";

async function logged(db: SupabaseClient, row: { kind: string; org_id: string; user_id: string; week: string }) {
  const { error } = await db.from("pulse_email_log").insert({
    kind: row.kind,
    org_id: row.org_id,
    user_id: row.user_id,
    week: row.week,
  });
  return !error;
}

export async function sendPulseLaunch(
  db: SupabaseClient,
  input: { orgId: string; userId: string; email: string; firstName: string; skipLog?: boolean },
) {
  if (!input.skipLog && !(await logged(db, { kind: "launch", org_id: input.orgId, user_id: input.userId, week: LAUNCH_WEEK }))) {
    return { skipped: "dup" as const };
  }
  const week = pulseMondayOf();
  const checkin = await createPulseMailCheckin(db, {
    userId: input.userId,
    week,
    expiresAt: fridayExpiryIso(week),
  });
  const mail = getPulseLaunchEmail({
    firstName: input.firstName,
    href: `${BYOUND_PUBLIC_ORIGIN}/dashboard/salarie/pulse`,
    faces: checkin.faces,
    scales: checkin.scales,
    formAction: checkin.formAction,
  });
  return sendEmail({
    to: input.email,
    from: EDGE_COCKPIT_FROM,
    subject: mail.subject,
    html: mail.html,
    skipBcc: true,
  });
}

export async function sendPulseRemind(
  db: SupabaseClient,
  input: { orgId: string; userId: string; email: string; firstName: string; week: string; expiresAt: string; skipLog?: boolean },
) {
  if (!input.skipLog && !(await logged(db, { kind: "remind", org_id: input.orgId, user_id: input.userId, week: input.week }))) {
    return { skipped: "dup" as const };
  }
  const checkin = await createPulseMailCheckin(db, {
    userId: input.userId,
    week: input.week,
    expiresAt: input.expiresAt,
  });
  const mail = getPulseRemindEmail({
    firstName: input.firstName,
    faces: checkin.faces,
    scales: checkin.scales,
    formAction: checkin.formAction,
    spaceHref: `${BYOUND_PUBLIC_ORIGIN}/dashboard/salarie/pulse`,
    unsubscribeHref: `${BYOUND_PUBLIC_ORIGIN}/api/pulse/unsubscribe?u=${input.userId}&sig=${signPulseUnsubscribe(input.userId)}`,
  });
  return sendEmail({
    to: input.email,
    from: EDGE_COCKPIT_FROM,
    subject: mail.subject,
    html: mail.html,
    skipBcc: true,
  });
}

export async function sendPulseDigest(
  db: SupabaseClient,
  input: {
    orgId: string;
    email: string;
    userId: string;
    week: string;
    insufficient: boolean;
    subject: string;
    preview: string;
    mood?: string;
    caption?: string;
    sentence?: string;
    participation?: string;
    dimensions?: Array<{ label: string; value: string; trend: string }>;
    watch?: string;
    skipLog?: boolean;
  },
) {
  if (!input.skipLog && !(await logged(db, { kind: "digest", org_id: input.orgId, user_id: input.userId, week: input.week }))) {
    return { skipped: "dup" as const };
  }
  const mail = getPulseDigestEmail({
    weekLabel: input.week,
    mood: input.mood,
    caption: input.caption,
    sentence: input.sentence,
    participation: input.participation,
    dimensions: input.dimensions,
    watch: input.watch,
    href: `${BYOUND_PUBLIC_ORIGIN}/dashboard/entreprise/pulse`,
    insufficient: input.insufficient,
  });
  return sendEmail({
    to: input.email,
    from: EDGE_COCKPIT_FROM,
    subject: input.subject || mail.subject,
    html: mail.html,
    skipBcc: true,
  });
}
