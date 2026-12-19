import { NextResponse } from "next/server";
import { requireSalariePulseContext } from "@/lib/pulse/access";
import { getServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const ctx = await requireSalariePulseContext();
  if (!ctx.ok) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: ctx.status });
  if (ctx.preview) return NextResponse.json({ error: "PREVIEW_READONLY" }, { status: 403 });
  const body = (await request.json().catch(() => null)) as { enabled?: boolean } | null;
  const userDb = await getServerClient();
  if (!userDb) return NextResponse.json({ error: "NO_DB" }, { status: 500 });
  await userDb.from("pulse_reminder_prefs").upsert({
    user_id: ctx.userId,
    reminders_enabled: body?.enabled !== false,
  });
  return NextResponse.json({ ok: true, remindersEnabled: body?.enabled !== false });
}
