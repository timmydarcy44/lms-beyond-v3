import { NextRequest, NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/auth/require-cron";

import { runBrochureFollowup } from "@/lib/cfa/brochure-followup";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const cronDenied = requireCronSecret(request);
  if (cronDenied) return cronDenied;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Indisponible" }, { status: 503 });
  const result = await runBrochureFollowup(db);
  return NextResponse.json(result);
}
