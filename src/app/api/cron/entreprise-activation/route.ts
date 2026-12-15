import { NextRequest, NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/auth/require-cron";
import { runEntrepriseActivationEmails } from "@/lib/entreprise/activation-emails";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

function isAuthorizedCron(request: Request): boolean {
  return requireCronSecret(request) === null;
}

async function handle(request: NextRequest) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const db = getServiceRoleClient();
  if (!db) {
    return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  }

  const orgId = request.nextUrl.searchParams.get("orgId")?.trim() || undefined;
  const stats = await runEntrepriseActivationEmails(db, { orgId });
  return NextResponse.json({ ok: true, ...stats });
}

export async function GET(request: NextRequest) {
  return handle(request);
}

export async function POST(request: NextRequest) {
  return handle(request);
}
