import { NextResponse } from "next/server";
import { addCalendarDaysKey } from "@/lib/control/staff-action-owner";
import { agendaTodayKey } from "@/lib/control/agenda/dates";
import { countLateAgendaActions, loadAgendaBoard } from "@/lib/control/agenda/load";
import { upsertAgendaEvent } from "@/lib/control/agenda/mutations";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const url = new URL(request.url);
  if (url.searchParams.get("lateCount") === "1") {
    const count = await countLateAgendaActions(auth.user.id, agendaTodayKey());
    return NextResponse.json({ count });
  }
  const today = agendaTodayKey();
  const from = url.searchParams.get("from") || `${addCalendarDaysKey(today, -14)}T00:00:00.000Z`;
  const to = url.searchParams.get("to") || `${addCalendarDaysKey(today, 45)}T00:00:00.000Z`;
  const board = await loadAgendaBoard(auth.user.id, { from, to });
  return NextResponse.json(board);
}

export async function POST(request: Request) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  try {
    const auth = await requireAgendaAdmin(request);
    if (auth.error || !auth.user) return auth.error;
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const result = await upsertAgendaEvent(body, auth.user.id);
    if ("error" in result && result.error) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ id: result.id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Enregistrement impossible";
    console.error("[agenda] POST", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
