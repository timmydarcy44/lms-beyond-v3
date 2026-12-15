import { NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { getServerClient, getServiceRoleClientOrFallback } from "@/lib/supabase/server";

export type SuperAdminGate =
  | { ok: true; user: { id: string; email: string | null } }
  | { ok: false; response: NextResponse };

/**
 * Garde Control /admin : session cookie (getUser) + rôle en base (super_admins / RPC).
 * L’allowlist e-mail existante reste dans isSuperAdmin() pour ne pas verrouiller Control.
 */
export async function requireSuperAdmin(): Promise<SuperAdminGate> {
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

  const service = (await getServiceRoleClientOrFallback()) ?? supabase;
  const { data: row } = await service
    .from("super_admins")
    .select("user_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  let inDb = Boolean(row?.user_id);
  if (!inDb) {
    const { data: rpc } = await supabase.rpc("is_super_admin", { p_user_id: user.id });
    inDb = rpc === true;
  }

  const allowed = inDb || (await isSuperAdmin());
  if (!allowed) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Interdit" }, { status: 403 }),
    };
  }

  return { ok: true, user: { id: user.id, email: user.email ?? null } };
}
