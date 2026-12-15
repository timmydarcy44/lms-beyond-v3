import { NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { setAgendaActionStatus, upsertAgendaAction } from "@/lib/control/agenda/mutations";
import { parseToolActionId } from "@/lib/control/agenda/tool-actions";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const { id } = await context.params;
  const decoded = decodeURIComponent(id);
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (body.status === "a_faire" || body.status === "fait") {
    if (Object.keys(body).length === 1) {
      const result = await setAgendaActionStatus(decoded, body.status);
      if ("error" in result && result.error) return NextResponse.json({ error: result.error }, { status: result.status });
      return NextResponse.json({ ok: true });
    }
  }
  if (parseToolActionId(decoded)) {
    return NextResponse.json({ error: "Cette action se termine depuis sa fiche d’origine" }, { status: 400 });
  }
  const result = await upsertAgendaAction(body, auth.user.id, decoded);
  if ("error" in result && result.error) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ id: result.id });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const { id } = await context.params;
  const decoded = decodeURIComponent(id);
  if (parseToolActionId(decoded)) {
    return NextResponse.json({ error: "Cette action se supprime depuis sa fiche d’origine" }, { status: 400 });
  }
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const removed = await db.from("agenda_actions").delete().eq("id", decoded);
  if (removed.error) return NextResponse.json({ error: removed.error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
