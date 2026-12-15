import { NextRequest, NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/auth/require-cron";
import { runBusinessSignaux } from "@/lib/crm/business-signaux";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const cronDenied = requireCronSecret(request);
  if (cronDenied) return cronDenied;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Indisponible" }, { status: 503 });
  const result = await runBusinessSignaux(db);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(result);
}
