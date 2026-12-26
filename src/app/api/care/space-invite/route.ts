import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token")?.trim() ?? "";
  if (!token) return NextResponse.json({ error: "Lien incomplet." }, { status: 400 });
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible." }, { status: 503 });
  const hash = createHash("sha256").update(token).digest("hex");
  const { data } = await db
    .from("expert_care_clients")
    .select("id,email,first_name,last_name,space_invite_used_at")
    .eq("space_invite_token_hash", hash)
    .maybeSingle();
  if (!data || data.space_invite_used_at) {
    return NextResponse.json({ error: "Ce lien n’est plus valable." }, { status: 404 });
  }
  return NextResponse.json({
    email: data.email,
    firstName: data.first_name,
    lastName: data.last_name,
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { token?: string } | null;
  const token = body?.token?.trim() ?? "";
  if (!token) return NextResponse.json({ error: "Lien incomplet." }, { status: 400 });
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible." }, { status: 503 });
  const hash = createHash("sha256").update(token).digest("hex");
  const { data } = await db
    .from("expert_care_clients")
    .select("id")
    .eq("space_invite_token_hash", hash)
    .is("space_invite_used_at", null)
    .maybeSingle();
  if (!data) return NextResponse.json({ error: "Ce lien n’est plus valable." }, { status: 404 });
  await db
    .from("expert_care_clients")
    .update({ space_invite_used_at: new Date().toISOString(), space_invite_token_hash: null })
    .eq("id", data.id);
  return NextResponse.json({ ok: true });
}
