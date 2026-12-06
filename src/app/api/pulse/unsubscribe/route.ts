import { NextRequest, NextResponse } from "next/server";
import { verifyPulseUnsubscribe } from "@/lib/pulse/mail-token";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const userId = request.nextUrl.searchParams.get("u") || "";
  const sig = request.nextUrl.searchParams.get("sig") || "";
  const db = getServiceRoleClient();
  if (db && userId && verifyPulseUnsubscribe(userId, sig)) {
    await db.from("pulse_reminder_prefs").upsert({ user_id: userId, reminders_enabled: false });
  }
  return NextResponse.redirect(new URL("/dashboard/salarie/pulse?rappels=off", request.url));
}
