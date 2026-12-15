import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { getServerClient, getServiceRoleClientOrFallback } from "@/lib/supabase/server";
import { JESSICA_STUDIO_ORG_ID } from "@/lib/jessica-contentin/studio-config";

export type JessicaStudioGate =
  | { ok: true; user: User }
  | { ok: false; response: NextResponse };

/**
 * Droit studio Jessica : session getUser() + appartenance org en base.
 * Pas de super-admin, pas d’e-mail en dur comme source d’autorité.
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
  const { data: membership } = await db
    .from("org_memberships")
    .select("org_id")
    .eq("user_id", user.id)
    .eq("org_id", JESSICA_STUDIO_ORG_ID)
    .limit(1)
    .maybeSingle();

  let inStudio = Boolean((membership as { org_id?: string } | null)?.org_id);
  if (!inStudio) {
    const { data: profile } = await db
      .from("profiles")
      .select("school_id, company_id")
      .eq("id", user.id)
      .maybeSingle();
    const school = String((profile as { school_id?: string | null } | null)?.school_id ?? "");
    const company = String((profile as { company_id?: string | null } | null)?.company_id ?? "");
    inStudio = school === JESSICA_STUDIO_ORG_ID || company === JESSICA_STUDIO_ORG_ID;
  }

  if (!inStudio) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Interdit" }, { status: 403 }),
    };
  }

  return { ok: true, user };
}
