import { NextResponse } from "next/server";
import { requireSalariePulseContext } from "@/lib/pulse/access";
import { getServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function DELETE() {
  const ctx = await requireSalariePulseContext();
  if (!ctx.ok) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: ctx.status });
  const userDb = await getServerClient();
  if (!userDb) return NextResponse.json({ error: "NO_DB" }, { status: 500 });
  const { error } = await userDb.from("pulse_private_history").delete().eq("user_id", ctx.userId);
  if (error) return NextResponse.json({ error: "DELETE_FAILED" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
