import { NextRequest, NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/auth/require-cron";
import { canSendPulseMail } from "@/lib/pulse/mail-guard";
import { sendPulseDigest, sendPulseLaunch, sendPulseRemind } from "@/lib/pulse/send";
import { buildAlerts, climateSentence, dimensionLabel, moodCaption } from "@/lib/pulse/insights";
import { lastClosedPulseWeek, pulseWindowState } from "@/lib/pulse/week";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function parisHour(now = new Date()) {
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", weekday: "short", hourCycle: "h23" });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  return { hour: Number(parts.hour), weekday: parts.weekday };
}

export async function GET(request: NextRequest) {
  const cronDenied = requireCronSecret(request);
  if (cronDenied) return cronDenied;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "NO_DB" }, { status: 503 });

  const { data: flushed } = await db.rpc("flush_pulse_inbox", { p_limit: 400 });
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - 24);
  await db.from("pulse_responses").delete().lt("week", cutoff.toISOString().slice(0, 10));
  const clock = parisHour();
  const window = pulseWindowState();
  let launched = 0;
  let reminded = 0;
  let digested = 0;
  let skippedReal = 0;

  const { data: orgs } = await db.from("pulse_settings").select("org_id, enabled, cse_confirmed").eq("enabled", true);
  const orgIds = (orgs ?? []).map((row) => String((row as { org_id: string }).org_id));
  const { data: orgRows } = orgIds.length
    ? await db.from("organizations").select("id, is_test").in("id", orgIds)
    : { data: [] };
  const testOrgs = new Set((orgRows ?? []).filter((row) => (row as { is_test?: boolean }).is_test === true).map((row) => String((row as { id: string }).id)));

  for (const row of orgs ?? []) {
    const settings = row as { org_id: string; cse_confirmed: boolean };
    if (!settings.cse_confirmed) continue;
    const orgIsTest = testOrgs.has(settings.org_id);

    const { data: members } = await db
      .from("profiles")
      .select("id, email, first_name, is_test, role")
      .eq("company_id", settings.org_id)
      .limit(500);

    for (const member of members ?? []) {
      const person = member as {
        id: string;
        email?: string | null;
        first_name?: string | null;
        is_test?: boolean | null;
        role?: string | null;
      };
      if (!person.email) continue;
      const allow = canSendPulseMail({
        email: person.email,
        isTestUser: person.is_test === true,
        orgIsTest,
      });
      if (!allow) {
        skippedReal += 1;
        continue;
      }

      const launch = await sendPulseLaunch(db, {
        orgId: settings.org_id,
        userId: person.id,
        email: person.email,
        firstName: person.first_name || "toi",
      });
      if (launch && "success" in launch && launch.success) launched += 1;

      if (clock.weekday === "Mon" && clock.hour === 9 && window.open) {
        const { data: done } = await db
          .from("pulse_participation")
          .select("user_id")
          .eq("user_id", person.id)
          .eq("week", window.week)
          .maybeSingle();
        const { data: prefs } = await db
          .from("pulse_reminder_prefs")
          .select("reminders_enabled")
          .eq("user_id", person.id)
          .maybeSingle();
        if (done || prefs?.reminders_enabled === false) continue;
        const friday = new Date(`${window.week}T23:59:59+01:00`);
        friday.setDate(friday.getDate() + 4);
        const remind = await sendPulseRemind(db, {
          orgId: settings.org_id,
          userId: person.id,
          email: person.email,
          firstName: person.first_name || "toi",
          week: window.week,
          expiresAt: friday.toISOString(),
        });
        if (remind && "success" in remind && remind.success) reminded += 1;
      }
    }

    if (clock.weekday === "Mon" && clock.hour === 8) {
      const closed = lastClosedPulseWeek();
      const { data: agg } = await db.rpc("get_pulse_aggregates", {
        p_org_id: settings.org_id,
        p_week: closed,
        p_weeks: 8,
      });
      const global = (agg as { global?: { suppressed?: boolean; n?: number; means?: { mood?: number; energy?: number; workload?: number; support?: number; recognition?: number } } })?.global;
      const insufficient = Boolean(global?.suppressed);
      const weeks = ((agg as { weeks?: Array<{ means?: Record<string, number> | null }> }).weeks ?? []) as Array<{
        means?: Record<string, number> | null;
      }>;
      const alerts = buildAlerts({
        series: weeks.map((w) => w.means ?? {}),
        latest: global?.means ?? {},
      });
      const subject = insufficient
        ? `Pulse · le climat de vos équipes, semaine du ${closed}`
        : alerts.some((a) => a.kind === "drop3")
          ? `Pulse · ${dimensionLabel(alerts.find((a) => a.kind === "drop3")!.dimension)} baisse depuis 3 semaines`
          : `Pulse · le climat de vos équipes, semaine du ${closed}`;
      const mood = global?.means?.mood ?? null;
      const admins = (members ?? []).filter((m) => {
        const role = String((m as { role?: string }).role ?? "").toLowerCase();
        return role === "entreprise" || role === "admin_hr" || role === "rh" || role === "admin";
      });
      for (const admin of admins) {
        const email = String((admin as { email?: string }).email ?? "");
        const allowDigest = canSendPulseMail({
          email,
          isTestUser: (admin as { is_test?: boolean }).is_test === true,
          orgIsTest,
        });
        if (!email || !allowDigest) {
          if (email) skippedReal += 1;
          continue;
        }
        const sent = await sendPulseDigest(db, {
          orgId: settings.org_id,
          email,
          userId: String((admin as { id: string }).id),
          week: closed,
          insufficient,
          subject,
          preview: `Température globale ${mood ?? "—"}/5 · participation ${(agg as { participants?: number }).participants ?? 0}/${(agg as { headcount?: number }).headcount ?? 0}`,
          mood: mood != null ? String(mood) : "—",
          caption: mood != null ? moodCaption(mood) : "—",
          sentence: climateSentence({ mood, workloadDelta: null, supportDelta: null }),
          participation: `${(agg as { participants?: number }).participants ?? 0}/${(agg as { headcount?: number }).headcount ?? 0}`,
          dimensions: [
            { label: "Énergie", value: String(global?.means?.energy ?? "—"), trend: "—" },
            { label: "Charge de travail", value: String(global?.means?.workload ?? "—"), trend: "—" },
            { label: "Soutien d’équipe", value: String(global?.means?.support ?? "—"), trend: "—" },
            { label: "Reconnaissance", value: String(global?.means?.recognition ?? "—"), trend: "—" },
          ],
          watch: alerts[0] ? `${alerts[0].title}. ${alerts[0].body}` : undefined,
        });
        if (sent && "success" in sent && sent.success) digested += 1;
      }
    }
  }

  return NextResponse.json({
    ok: true,
    flushed: flushed ?? 0,
    launched,
    reminded,
    digested,
    skippedReal,
  });
}
