import { NextResponse } from "next/server";
import { hashFeedToken } from "@/lib/control/agenda/ics-crypto";
import { buildMemberAgendaIcs } from "@/lib/control/agenda/export-ics";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token: raw } = await context.params;
  const token = raw.replace(/\.ics$/i, "").trim();
  if (!token || token.length < 16) {
    return new NextResponse("Not found", { status: 404 });
  }
  const db = getServiceRoleClient();
  if (!db) return new NextResponse("Service indisponible", { status: 503 });
  const hash = hashFeedToken(token);
  const found = await db
    .from("agenda_feed_tokens")
    .select("user_id, revoked_at")
    .eq("token_hash", hash)
    .maybeSingle();
  if (!found.data || found.data.revoked_at) {
    return new NextResponse("Not found", { status: 404 });
  }
  const ics = await buildMemberAgendaIcs(String(found.data.user_id));
  if (!ics) return new NextResponse("Service indisponible", { status: 503 });
  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Disposition": 'attachment; filename="byound-agenda.ics"',
    },
  });
}
