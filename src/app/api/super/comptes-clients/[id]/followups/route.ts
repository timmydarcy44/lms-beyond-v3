import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { resolveFollowupEntry } from "@/lib/crm/followup-entry";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, ctx: Ctx) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  if (!(await isSuperAdmin())) return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  const { id } = await ctx.params;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const { data, error } = await db
    .from("org_followups")
    .select("id, entry_kind, body, due_date, done_at, owner_email, created_by_email, created_at")
    .eq("org_id", id)
    .order("created_at", { ascending: false })
    .limit(80);
  if (error) return NextResponse.json({ followups: [] });
  return NextResponse.json({ followups: data ?? [] });
}

export async function POST(req: NextRequest, ctx: Ctx) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const supabase = await getServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user || !(await isSuperAdmin())) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const text = String(body?.body ?? "").trim();
  if (!text) return NextResponse.json({ error: "Texte requis" }, { status: 400 });
  const followup = resolveFollowupEntry({
    entryKind: body?.entry_kind ? String(body.entry_kind) : "note",
    actionType: body?.entry_kind === "note" ? "note" : "other",
    dueDate: body?.due_date ? String(body.due_date) : null,
    schedule: String(body?.entry_kind ?? "") === "action",
  });
  if (!followup.ok) return NextResponse.json({ error: followup.error }, { status: 400 });

  const { data, error } = await db
    .from("org_followups")
    .insert({
      org_id: id,
      entry_kind: followup.entryKind,
      body: text,
      due_date: followup.dueDate,
      owner_email: auth.user.email ?? null,
      created_by_email: auth.user.email ?? null,
    })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ followup: data });
}
