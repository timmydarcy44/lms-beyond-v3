import { after, NextResponse } from "next/server";
import { deleteAgendaEvent, moveAgendaEvent, patchAgendaEventNotes, upsertAgendaEvent } from "@/lib/control/agenda/mutations";
import { notifyAgendaEventScheduled } from "@/lib/control/agenda/notify-scheduled";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAgendaAdmin();
  if (auth.error || !auth.user) return auth.error;
  const { id } = await context.params;
  if (id.startsWith("ext-")) return NextResponse.json({ error: "Lecture seule" }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (body.startsAt && body.endsAt && Object.keys(body).every((key) => ["startsAt", "endsAt", "starts_at", "ends_at"].includes(key))) {
    const moved = await moveAgendaEvent(id, String(body.startsAt ?? body.starts_at), String(body.endsAt ?? body.ends_at), auth.user.id);
    if ("error" in moved && moved.error) return NextResponse.json({ error: moved.error }, { status: moved.status });
    return NextResponse.json({ id: moved.id });
  }
  const noteKeys = Object.keys(body);
  const briefKeys = new Set(["notes", "report", "objective", "needs", "nextStep", "next_step", "presentIds", "present_ids", "presentOther", "present_other"]);
  if (noteKeys.length && noteKeys.every((key) => briefKeys.has(key))) {
    const patched = await patchAgendaEventNotes(id, auth.user.id, {
      notes: typeof body.notes === "string" ? body.notes : undefined,
      report: typeof body.report === "string" ? body.report : undefined,
      objective: typeof body.objective === "string" ? body.objective : undefined,
      needs: typeof body.needs === "string" ? body.needs : undefined,
      nextStep: typeof body.nextStep === "string" ? body.nextStep : typeof body.next_step === "string" ? body.next_step : undefined,
      presentIds: Array.isArray(body.presentIds) ? body.presentIds.map(String) : Array.isArray(body.present_ids) ? body.present_ids.map(String) : undefined,
      presentOther: typeof body.presentOther === "string" ? body.presentOther : typeof body.present_other === "string" ? body.present_other : undefined,
    });
    if ("error" in patched && patched.error) return NextResponse.json({ error: patched.error }, { status: patched.status });
    return NextResponse.json({ id: patched.id });
  }
  const result = await upsertAgendaEvent(body, auth.user.id, id);
  if ("error" in result && result.error) return NextResponse.json({ error: result.error }, { status: result.status });
  if (body.notifyScheduled === true && result.id) {
    const eventId = result.id;
    const inviteEmail = String(body.inviteEmail ?? "").trim().toLowerCase();
    const extraContactEmail = String(body.contactEmail ?? body.contact_email ?? "");
    const skipEmails = body.inviteSend === true && inviteEmail ? [inviteEmail] : [];
    after(() =>
      notifyAgendaEventScheduled({ eventId, extraContactEmail, skipEmails }).catch((error) => {
        console.error("[agenda] notify after update", error);
      }),
    );
  }
  return NextResponse.json({ id: result.id });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAgendaAdmin();
  if (auth.error || !auth.user) return auth.error;
  const { id } = await context.params;
  if (id.startsWith("ext-")) return NextResponse.json({ error: "Lecture seule" }, { status: 403 });
  const result = await deleteAgendaEvent(id, auth.user.id);
  if ("error" in result && result.error) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true });
}
