import { NextResponse } from "next/server";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";
import { hashFeedToken, newFeedToken } from "@/lib/control/agenda/ics-crypto";
import { subscriptionUrls } from "@/lib/control/agenda/export-ics";
import { publicAppUrl } from "@/lib/env";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const token = await db
    .from("agenda_feed_tokens")
    .select("created_at")
    .eq("user_id", auth.user.id)
    .is("revoked_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return NextResponse.json({
    hasToken: Boolean(token.data),
    createdAt: token.data?.created_at ?? null,
  });
}

export async function POST(request: Request) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const body = (await request.json().catch(() => ({}))) as { regenerate?: boolean; ensure?: boolean };
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const existing = await db
    .from("agenda_feed_tokens")
    .select("id, created_at")
    .eq("user_id", auth.user.id)
    .is("revoked_at", null)
    .maybeSingle();
  if (existing.data && body.ensure && !body.regenerate) {
    return NextResponse.json({ hasToken: true, createdAt: existing.data.created_at });
  }
  if (existing.data) {
    await db
      .from("agenda_feed_tokens")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", existing.data.id)
      .eq("user_id", auth.user.id);
  }
  const token = newFeedToken();
  const inserted = await db.from("agenda_feed_tokens").insert({
    user_id: auth.user.id,
    token_hash: hashFeedToken(token),
  });
  if (inserted.error) return NextResponse.json({ error: inserted.error.message }, { status: 500 });
  const urls = subscriptionUrls(token, publicAppUrl());
  return NextResponse.json({ hasToken: true, url: urls.https, webcal: urls.webcal });
}
