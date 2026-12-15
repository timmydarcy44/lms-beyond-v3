import { NextResponse } from "next/server";
import type { UserRole } from "@/lib/auth/user-role";
import { UserRole as Roles } from "@/lib/auth/user-role";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { getServerClient, getServiceRoleClientOrFallback } from "@/lib/supabase/server";

export type RequestUser = {
  id: string;
  orgId: string;
  role: UserRole;
};

function mapProfileRole(raw: string | null | undefined, superOk: boolean): UserRole {
  if (superOk) return Roles.SUPER_ADMIN;
  const r = String(raw ?? "").trim().toUpperCase();
  if (r === "SUPER_ADMIN" || r === "SUPER-ADMIN") return Roles.SUPER_ADMIN;
  if (r === "ADMIN" || r === "FORMATEUR") return Roles.ADMIN;
  if (r === "EVALUATOR" || r === "EVALUATEUR") return Roles.EVALUATOR;
  return Roles.EARNER;
}

export const requireRole = async (request: Request, roles: UserRole[]) => {
  const supabase = await getServerClient();
  if (!supabase) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Service indisponible" }, { status: 503 }),
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Non authentifié" }, { status: 401 }),
    };
  }

  const superOk = await isSuperAdmin();
  const db = (await getServiceRoleClientOrFallback()) ?? supabase;
  const { data: profile } = await db
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  const { data: memberships } = await db
    .from("org_memberships")
    .select("org_id")
    .eq("user_id", user.id);

  const orgIds = Array.from(
    new Set(
      (memberships ?? [])
        .map((row) => String((row as { org_id?: string }).org_id ?? "").trim())
        .filter(Boolean),
    ),
  );
  const role = mapProfileRole(
    (profile as { role?: string | null } | null)?.role,
    superOk,
  );

  const allowed =
    roles.includes(role) ||
    (superOk && (roles.includes(Roles.SUPER_ADMIN) || roles.includes(Roles.ADMIN)));

  if (!allowed) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "FORBIDDEN" }, { status: 403 }),
    };
  }

  const requestedOrg = request.headers.get("x-org-id")?.trim() ?? "";
  if (requestedOrg) {
    if (!superOk && !orgIds.includes(requestedOrg)) {
      return {
        ok: false as const,
        response: NextResponse.json({ error: "ORG_FORBIDDEN" }, { status: 403 }),
      };
    }
  }

  return {
    ok: true as const,
    user: {
      id: user.id,
      orgId: requestedOrg || orgIds[0] || "",
      role,
    },
  };
};
