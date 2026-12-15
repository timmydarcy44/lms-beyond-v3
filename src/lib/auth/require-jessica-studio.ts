import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { getServerClient, getServiceRoleClientOrFallback } from "@/lib/supabase/server";

export type JessicaStudioGate =
  | { ok: true; user: User }
  | { ok: false; response: NextResponse };

/**
 * Droit studio Jessica : session getUser() + ligne jessica_studio_staff.
 * Pas de super-admin, pas d’e-mail, pas school_id / company_id / membership org.
 */
export async function requireJessicaStudio(): Promise<JessicaStudioGate> {
  const supabase = await getServerClient();
  if (!supabase) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Service indisponible" }, { status: 503 }),
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Non authentifié" }, { status: 401 }),
    };
  }

  const db = (await getServiceRoleClientOrFallback()) ?? supabase;
  const { data: staff, error } = await db
    .from("jessica_studio_staff")
    .select("user_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (error && /jessica_studio_staff|schema cache/i.test(error.message ?? "")) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Service indisponible" }, { status: 503 }),
    };
  }

  if (!staff?.user_id) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Interdit" }, { status: 403 }),
    };
  }

  return { ok: true, user };
}
