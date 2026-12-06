import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { requireEntreprisePulse } from "@/lib/pulse/access";
import { lastClosedPulseWeek, pulseMondayOf } from "@/lib/pulse/week";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const entreprise = await requireEntreprisePulse();
  if (entreprise.ok) {
    const db = getServiceRoleClient();
    const week = pulseMondayOf();
    let seen = false;
    if (db) {
      const session = await getSession();
      if (session?.id) {
        const { data } = await db
          .from("pulse_card_seen")
          .select("week")
          .eq("user_id", session.id)
          .eq("week", week)
          .maybeSingle();
        seen = Boolean(data);
      }
    }
    const { data: agg } = db
      ? await db.rpc("get_pulse_aggregates", {
          p_org_id: entreprise.organizationId,
          p_week: lastClosedPulseWeek(),
          p_weeks: 1,
        })
      : { data: null };
    return NextResponse.json({
      space: "entreprise",
      enabled: Boolean(entreprise.settings?.enabled),
      cseConfirmed: Boolean(entreprise.settings?.cse_confirmed),
      cardSeen: seen,
      preview: agg,
    });
  }

  const session = await getSession();
  if (!session?.id) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
}
