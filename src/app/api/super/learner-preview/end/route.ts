import { NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { LEARNER_PREVIEW_COOKIE, LEARNER_PREVIEW_RETURN_COOKIE } from "@/lib/control/learner-preview";
import { getServerClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

export async function POST() {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const supabase = await getServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user || !(await isSuperAdmin())) {
    return NextResponse.json({ error: "Réservé au staff Byound" }, { status: 403 });
  }
  const response = NextResponse.json({ ok: true });
  const clear = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };
  response.cookies.set(LEARNER_PREVIEW_COOKIE, "", clear);
  response.cookies.set(LEARNER_PREVIEW_RETURN_COOKIE, "", clear);
  return response;
}
