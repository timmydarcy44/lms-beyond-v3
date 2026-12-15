import { NextRequest, NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/auth/require-cron";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { processDueFormationMails } from "@/lib/formation-documents/process-scheduled";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const cronDenied = requireCronSecret(request);
  if (cronDenied) return cronDenied;

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Indisponible" }, { status: 503 });

  const result = await processDueFormationMails(service, 50);
  return NextResponse.json({ ok: true, ...result });
}
