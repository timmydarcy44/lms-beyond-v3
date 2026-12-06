import { NextResponse } from "next/server";
import { getRequestAuthUser } from "@/lib/auth/request-user";
import { isSuperAdminEmailAllowlisted } from "@/lib/auth/super-admin-email-allowlist";
import { getServiceRoleClient } from "@/lib/supabase/server";

export async function requireAgendaAdmin(request: Request) {
  const user = await getRequestAuthUser(request);
  if (!user) {
    return { error: NextResponse.json({ error: "Accès refusé" }, { status: 403 }), user: null };
  }
  if (isSuperAdminEmailAllowlisted(user.email)) {
    return { error: null, user };
  }
  const db = getServiceRoleClient();
  if (db) {
    const row = await db
      .from("super_admins")
      .select("user_id")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle();
    if (row.data) return { error: null, user };
  }
  return { error: NextResponse.json({ error: "Accès refusé" }, { status: 403 }), user: null };
}
