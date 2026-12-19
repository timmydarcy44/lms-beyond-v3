import { NextResponse } from "next/server";
import { requireSalariePulseContext } from "@/lib/pulse/access";
import { decryptPulseHistory } from "@/lib/pulse/crypto";
import { rotatingQuestionForMonth } from "@/lib/pulse/questions";
import { employeePulseCardVisible } from "@/lib/pulse/visibility";
import { lastNMondays, pulseWindowState } from "@/lib/pulse/week";
import { getServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await requireSalariePulseContext();
  if (!ctx.ok) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: ctx.status });
  const window = pulseWindowState();
  const enabled = Boolean(ctx.settings?.enabled);
  const cse = Boolean(ctx.settings?.cse_confirmed);

  const { data: participation } = await ctx.db
    .from("pulse_participation")
    .select("week")
    .eq("user_id", ctx.userId)
    .eq("week", window.week)
    .maybeSingle();
  const hasAnswered = Boolean(participation);

  const { data: prefs } = await ctx.db
    .from("pulse_reminder_prefs")
    .select("reminders_enabled")
    .eq("user_id", ctx.userId)
    .maybeSingle();

  const userDb = await getServerClient();
  const history: Array<Record<string, unknown>> = [];
  if (userDb) {
    const { data: rows } = await userDb
      .from("pulse_private_history")
      .select("week, ciphertext")
      .eq("user_id", ctx.userId)
      .order("week", { ascending: false })
      .limit(8);
    for (const row of rows ?? []) {
      try {
        history.push(decryptPulseHistory(ctx.userId, String((row as { ciphertext: string }).ciphertext)));
      } catch {
        history.push({ week: (row as { week: string }).week, unavailable: true });
      }
    }
  }

  const rotating = rotatingQuestionForMonth(window.year, window.monthIndex0);
  const cardVisible = employeePulseCardVisible({
    enabled,
    cseConfirmed: cse,
    hasAnswered,
  });

  return NextResponse.json({
    enabled,
    cseConfirmed: cse,
    week: window.week,
    windowOpen: window.open,
    hasAnswered,
    preview: ctx.preview,
    cardVisible,
    remindersEnabled: prefs?.reminders_enabled !== false,
    rotating,
    history,
    weeksGuide: lastNMondays(window.week, 8),
  });
}
