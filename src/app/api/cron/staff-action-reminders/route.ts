import { NextRequest, NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/auth/require-cron";
import { runStaffActionReminders } from "@/lib/control/staff-action-reminders";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const cronDenied = requireCronSecret(request);
  if (cronDenied) return cronDenied;
  const result = await runStaffActionReminders();
  return NextResponse.json(result);
}
