import { NextResponse } from "next/server";
import { deleteAgendaEvent, moveAgendaEvent, upsertAgendaEvent } from "@/lib/control/agenda/mutations";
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
  const result = await upsertAgendaEvent(body, auth.user.id, id);
  if ("error" in result && result.error) return NextResponse.json({ error: result.error }, { status: result.status });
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
