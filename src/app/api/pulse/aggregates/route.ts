import { NextResponse } from "next/server";
import { requireEntreprisePulse } from "@/lib/pulse/access";
import { lastClosedPulseWeek, lastNMondays } from "@/lib/pulse/week";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await requireEntreprisePulse();
  if (!ctx.ok) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: ctx.status });
  if (!ctx.settings?.enabled) return NextResponse.json({ error: "INACTIVE" }, { status: 404 });

  const week = lastClosedPulseWeek();
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "NO_DB" }, { status: 500 });

  const { data, error } = await db.rpc("get_pulse_aggregates", {
    p_org_id: ctx.organizationId,
    p_week: week,
    p_weeks: 8,
  });
  if (error) return NextResponse.json({ error: "AGG_FAILED" }, { status: 500 });
  return NextResponse.json({
    cseConfirmed: Boolean(ctx.settings.cse_confirmed),
    enabled: true,
    closedWeek: week,
    guide: lastNMondays(week, 8),
    aggregates: data,
  });
}
