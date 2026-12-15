import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { UserRole } from "@prisma/client";
import { getServerClient, getServiceRoleClientOrFallback } from "@/lib/supabase/server";

export type EarnerSessionContext = {
  userId: string;
  orgId: string;
  orgIds: string[];
  role: UserRole;
};

export async function resolveEarnerContextFromSession(): Promise<EarnerSessionContext | null> {
  const supabase = await getServerClient();
  if (!supabase) return null;

  const { data: authData } = await supabase.auth.getUser();
  const userId = authData?.user?.id;
  if (!userId) return null;

  const orgClient = (await getServiceRoleClientOrFallback()) ?? supabase;
  const { data: memberships } = await orgClient
    .from("org_memberships")
    .select("org_id")
    .eq("user_id", userId);

  const orgIds = Array.from(
    new Set(
      (memberships ?? [])
        .map((row) => String((row as { org_id?: string }).org_id ?? "").trim())
        .filter(Boolean),
    ),
  );
  if (orgIds.length === 0) return null;

  return {
    userId,
    orgId: orgIds[0],
    orgIds,
    role: UserRole.EARNER,
  };
}

export async function requireEarnerSession(_request: NextRequest) {
  const supabase = await getServerClient();
  if (!supabase) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Service indisponible" }, { status: 503 }),
    };
  }
  const { data: authData } = await supabase.auth.getUser();
  if (!authData?.user?.id) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Non authentifié" }, { status: 401 }),
    };
  }

  const session = await resolveEarnerContextFromSession();
  if (session) {
    return {
      ok: true as const,
      user: {
        id: session.userId,
        orgId: session.orgId,
        role: session.role,
      },
      orgIds: session.orgIds,
    };
  }

  return {
    ok: false as const,
    response: NextResponse.json({ error: "FORBIDDEN" }, { status: 403 }),
  };
}
