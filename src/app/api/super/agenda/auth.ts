import { NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { getServerClient } from "@/lib/supabase/server";

export async function requireAgendaAdmin() {
  const supabase = await getServerClient();
  const { data } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  if (!data.user || !(await isSuperAdmin())) {
    return { error: NextResponse.json({ error: "Accès refusé" }, { status: 403 }), user: null };
  }
  return { error: null, user: data.user };
}
