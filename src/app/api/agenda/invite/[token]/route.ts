import { NextResponse } from "next/server";
import { respondAgendaInvite } from "@/lib/control/agenda/invites";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const action = body.action === "declined" ? "declined" : "accepted";
  const result = await respondAgendaInvite(token, action);
  if ("error" in result && result.error) {
    return NextResponse.json({ error: result.error, already: "already" in result ? result.already : undefined }, { status: result.status });
  }
  return NextResponse.json({ ok: true, status: result.status });
}
