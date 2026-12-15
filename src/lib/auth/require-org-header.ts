import { NextResponse } from "next/server";
import { getServiceRoleClient } from "@/lib/supabase/server";

export async function requireRequestedOrgId(
  request: Request,
  userId: string,
  opts?: { allowSuperAdmin?: boolean },
): Promise<
  | { ok: true; orgId: string }
  | { ok: false; response: NextResponse }
> {
  const orgId = request.headers.get("x-org-id")?.trim() ?? "";
  if (!orgId) {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: "MISSING_ORG_ID" }, { status: 400 }),
    };
  }

  const db = getServiceRoleClient();
  if (!db) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Service indisponible" }, { status: 503 }),
    };
  }

  if (opts?.allowSuperAdmin) {
    const { data: sa } = await db
      .from("super_admins")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();
    if (sa?.user_id) return { ok: true, orgId };
  }

  const { data: membership } = await db
    .from("org_memberships")
    .select("org_id, role")
    .eq("org_id", orgId)
    .eq("user_id", userId)
    .maybeSingle();

  if (!membership) {
    return {
      ok: false,
      response: NextResponse.json({ error: "ORG_FORBIDDEN" }, { status: 403 }),
    };
  }
  return { ok: true, orgId };
}
