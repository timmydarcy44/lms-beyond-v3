import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { requireEntreprisePulse } from "@/lib/pulse/access";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST() {
  const ctx = await requireEntreprisePulse();
  if (!ctx.ok) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: ctx.status });
  if (!ctx.settings?.enabled) return NextResponse.json({ error: "INACTIVE" }, { status: 403 });
  const session = await getSession();
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "NO_DB" }, { status: 500 });
  await db
    .from("pulse_settings")
    .update({
      cse_confirmed: true,
      cse_confirmed_by: session?.id ?? null,
      cse_confirmed_at: new Date().toISOString(),
    })
    .eq("org_id", ctx.organizationId);
  return NextResponse.json({ ok: true });
}
