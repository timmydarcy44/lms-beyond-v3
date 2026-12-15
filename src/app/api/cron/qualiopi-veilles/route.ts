import { NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/auth/require-cron";
import { runQualiopiWeeklyVeilles } from "@/lib/qualiopi/veille-run";

function isAuthorizedCron(request: Request): boolean {
  return requireCronSecret(request) === null;
}

/** Lundi 08:00 UTC ≈ 9h Paris en hiver — synthèse des 3 veilles Qualiopi. */
export async function GET(request: Request) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const result = await runQualiopiWeeklyVeilles({ sendEmail: true });
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  return GET(request);
}
