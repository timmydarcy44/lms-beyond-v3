import { NextRequest, NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/auth/require-cron";
import { sendOfferReminders } from "@/lib/offres/reminders";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const cronDenied = requireCronSecret(request);
  if (cronDenied) return cronDenied;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ sent: 0 }, { status: 503 });
  const result = await sendOfferReminders(db);
  return NextResponse.json(result);
}
