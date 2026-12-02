import { NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { setAgendaActionStatus, upsertAgendaAction } from "@/lib/control/agenda/mutations";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAgendaAdmin();
  if (auth.error || !auth.user) return auth.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (body.status === "a_faire" || body.status === "fait") {
    if (Object.keys(body).length === 1) {
      const result = await setAgendaActionStatus(id, body.status);
      if ("error" in result && result.error) return NextResponse.json({ error: result.error }, { status: result.status });
      return NextResponse.json({ ok: true });
    }
  }
  const result = await upsertAgendaAction(body, auth.user.id, id);
  if ("error" in result && result.error) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ id: result.id });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAgendaAdmin();
  if (auth.error || !auth.user) return auth.error;
  const { id } = await context.params;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const removed = await db.from("agenda_actions").delete().eq("id", id);
  if (removed.error) return NextResponse.json({ error: removed.error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
