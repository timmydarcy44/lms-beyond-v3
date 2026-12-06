import { NextRequest, NextResponse } from "next/server";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";
import { syncAgendaFeeds } from "@/lib/control/agenda/sync-feeds";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function cronAuthorized(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return process.env.NODE_ENV !== "production";
  return request.headers.get("authorization") === `Bearer ${cronSecret}`;
}

export async function GET(request: NextRequest) {
  if (!cronAuthorized(request)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  return NextResponse.json(await syncAgendaFeeds());
}

export async function POST(request: NextRequest) {
  if (cronAuthorized(request)) {
    return NextResponse.json(await syncAgendaFeeds());
  }
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const body = (await request.json().catch(() => ({}))) as { feedId?: string };
  return NextResponse.json(await syncAgendaFeeds({ userId: auth.user.id, feedId: body.feedId }));
}
