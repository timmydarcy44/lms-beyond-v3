import { after, NextResponse } from "next/server";
import { addCalendarDaysKey } from "@/lib/control/staff-action-owner";
import { agendaTodayKey } from "@/lib/control/agenda/dates";
import { countLateAgendaActions, loadAgendaBoard } from "@/lib/control/agenda/load";
import { upsertAgendaEvent } from "@/lib/control/agenda/mutations";
import { notifyAgendaEventScheduled } from "@/lib/control/agenda/notify-scheduled";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAgendaAdmin();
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
  try {
    const auth = await requireAgendaAdmin();
    if (auth.error || !auth.user) return auth.error;
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const result = await upsertAgendaEvent(body, auth.user.id);
    if ("error" in result && result.error) return NextResponse.json({ error: result.error }, { status: result.status });
    if (result.id && body.notifyScheduled !== false) {
      const eventId = result.id;
      const inviteEmail = String(body.inviteEmail ?? "").trim().toLowerCase();
      const extraContactEmail = String(body.contactEmail ?? body.contact_email ?? "");
      const skipEmails = body.inviteSend === true && inviteEmail ? [inviteEmail] : [];
      after(() =>
        notifyAgendaEventScheduled({ eventId, extraContactEmail, skipEmails }).catch((error) => {
          console.error("[agenda] notify after create", error);
        }),
      );
    }
    return NextResponse.json({ id: result.id }, { status: result.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Enregistrement impossible";
    console.error("[agenda] POST", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
