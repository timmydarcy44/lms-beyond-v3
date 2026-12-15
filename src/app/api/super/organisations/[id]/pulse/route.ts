import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Params) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  if (!(await isSuperAdmin())) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const { id } = await params;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "NO_DB" }, { status: 500 });
  const { data } = await db.from("pulse_settings").select("*").eq("org_id", id).maybeSingle();
  return NextResponse.json({ settings: data });
}

export async function PATCH(request: Request, { params }: Params) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  if (!(await isSuperAdmin())) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { enabled?: boolean } | null;
  const session = await getSession();
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "NO_DB" }, { status: 500 });
  const enabled = body?.enabled === true;
  const { data: existing } = await db.from("pulse_settings").select("*").eq("org_id", id).maybeSingle();
  const wasEnabled = Boolean((existing as { enabled?: boolean } | null)?.enabled);
  const keepCse = Boolean((existing as { cse_confirmed?: boolean } | null)?.cse_confirmed);
  const resetCse = enabled && !wasEnabled;
  await db.from("pulse_settings").upsert({
    org_id: id,
    enabled,
    activated_at: enabled ? (wasEnabled ? (existing as { activated_at?: string | null }).activated_at ?? new Date().toISOString() : new Date().toISOString()) : (existing as { activated_at?: string | null } | null)?.activated_at ?? null,
    activated_by: enabled ? session?.id ?? (existing as { activated_by?: string | null } | null)?.activated_by ?? null : (existing as { activated_by?: string | null } | null)?.activated_by ?? null,
    cse_confirmed: resetCse ? false : keepCse,
    cse_confirmed_by: resetCse ? null : (existing as { cse_confirmed_by?: string | null } | null)?.cse_confirmed_by ?? null,
    cse_confirmed_at: resetCse ? null : (existing as { cse_confirmed_at?: string | null } | null)?.cse_confirmed_at ?? null,
  });
  return NextResponse.json({ ok: true, enabled, cseConfirmed: resetCse ? false : keepCse });
}
