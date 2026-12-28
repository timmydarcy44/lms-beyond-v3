import { NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import { PRATICIEN_PREVIEW_COOKIE, PRATICIEN_PREVIEW_RETURN_COOKIE } from "@/lib/control/constants";
import { getServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST() {
  const gate = await requireSuperAdmin();
  if (!gate.ok) return gate.response;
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
  response.cookies.set(PRATICIEN_PREVIEW_COOKIE, "", clear);
  response.cookies.set(PRATICIEN_PREVIEW_RETURN_COOKIE, "", clear);
  return response;
}
