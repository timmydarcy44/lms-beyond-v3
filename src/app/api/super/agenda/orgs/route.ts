import { NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { requireAgendaAdmin } from "@/app/api/super/agenda/auth";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const auth = await requireAgendaAdmin(request);
  if (auth.error || !auth.user) return auth.error;
  const q = new URL(request.url).searchParams.get("q")?.replace(/[%_,]/g, " ").trim() ?? "";
  if (q.length < 2) return NextResponse.json({ items: [] });
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ items: [] });
  const found = await db.from("organizations").select("id, name").ilike("name", `%${q}%`).limit(8);
  const items = (found.data ?? []).map((row) => ({ id: row.id, name: row.name || "Organisation" }));
  return NextResponse.json({ items });
}
