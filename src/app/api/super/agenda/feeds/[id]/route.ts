import { NextResponse } from "next/server";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";
import { syncAgendaFeeds } from "@/lib/control/agenda/sync-feeds";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const patch: Record<string, unknown> = {};
  if (typeof body.enabled === "boolean") patch.enabled = body.enabled;
  if (typeof body.label === "string" && body.label.trim()) patch.label = body.label.trim();
  if (body.importMode === "busy_only" || body.importMode === "full") patch.import_mode = body.importMode;
  const updated = await db.from("agenda_external_feeds").update(patch).eq("id", id).eq("user_id", auth.user.id);
  if (updated.error) return NextResponse.json({ error: updated.error.message }, { status: 500 });
  if (patch.import_mode) await syncAgendaFeeds({ userId: auth.user.id, feedId: id });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const { id } = await context.params;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const removed = await db.from("agenda_external_feeds").delete().eq("id", id).eq("user_id", auth.user.id);
  if (removed.error) return NextResponse.json({ error: removed.error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
