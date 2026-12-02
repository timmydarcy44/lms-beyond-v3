import { NextRequest, NextResponse } from "next/server";
import { runStaffActionReminders } from "@/lib/control/staff-action-reminders";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  const result = await runStaffActionReminders();
  return NextResponse.json(result);
}
