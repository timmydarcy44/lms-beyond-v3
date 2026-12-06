import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { requireEntreprisePulse } from "@/lib/pulse/access";
import { pulseMondayOf } from "@/lib/pulse/week";
import { getServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST() {
  const ctx = await requireEntreprisePulse();
  if (!ctx.ok) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: ctx.status });
  const session = await getSession();
  const userDb = await getServerClient();
  if (!session?.id || !userDb) return NextResponse.json({ error: "NO_DB" }, { status: 500 });
  await userDb.from("pulse_card_seen").upsert({ user_id: session.id, week: pulseMondayOf() });
  return NextResponse.json({ ok: true });
}
