import { createHash } from "crypto";
import { resolveEntrepriseAssistantAccess } from "@/lib/entreprise/assistant-access";
import { getSession } from "@/lib/auth/session";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { resolveEffectiveSalarieUserId } from "@/lib/control/learner-preview";
import { resolvePulseOrgId } from "@/lib/pulse/org";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";

export { resolvePulseOrgId } from "@/lib/pulse/org";

export function pulseTeamId(orgId: string, department: string | null | undefined): string | null {
  const label = department?.trim();
  if (!label) return null;
  const hex = createHash("sha256").update(`${orgId}:${label.toLowerCase()}`).digest("hex").slice(0, 32);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export async function loadPulseSettings(orgId: string) {
  const db = getServiceRoleClient();
  if (!db) return null;
  const { data } = await db.from("pulse_settings").select("*").eq("org_id", orgId).maybeSingle();
  return (data as {
    org_id: string;
    enabled: boolean;
    cse_confirmed: boolean;
    activated_at?: string | null;
  } | null) ?? null;
}

export async function requireSalariePulseContext() {
  const session = await getSession();
  if (!session?.id) return { ok: false as const, status: 401 as const };
  const db = getServiceRoleClient() ?? (await getServerClient());
  if (!db) return { ok: false as const, status: 500 as const };
  const { userId, preview } = await resolveEffectiveSalarieUserId(session.id);
  const previewing = Boolean(preview && userId !== session.id);

  const { data: profile } = await db
    .from("profiles")
    .select("id, company_id, first_name, email, department")
    .eq("id", userId)
    .maybeSingle();

  let employeeCompanyId: string | null = null;
  if (!String((profile as { company_id?: string | null } | null)?.company_id ?? "").trim()) {
    const { data: emp } = await db
      .from("employees")
      .select("company_id")
      .eq("profile_id", userId)
      .limit(1)
      .maybeSingle();
    employeeCompanyId = String((emp as { company_id?: string | null } | null)?.company_id ?? "").trim() || null;
  }

  let membershipOrgId: string | null = null;
  if (!String((profile as { company_id?: string | null } | null)?.company_id ?? "").trim() && !employeeCompanyId) {
    const { data: membership } = await db
      .from("org_memberships")
      .select("org_id")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle();
    membershipOrgId = String((membership as { org_id?: string | null } | null)?.org_id ?? "").trim() || null;
  }

  const orgId = resolvePulseOrgId({
    profileCompanyId: (profile as { company_id?: string | null } | null)?.company_id,
    employeeCompanyId,
    membershipOrgId,
  });
  if (!orgId) return { ok: false as const, status: 403 as const };
  const settings = await loadPulseSettings(orgId);
  return {
    ok: true as const,
    userId,
    orgId,
    preview: previewing,
    email: (profile as { email?: string | null } | null)?.email ?? session.email,
    firstName: (profile as { first_name?: string | null } | null)?.first_name ?? null,
    department: (profile as { department?: string | null } | null)?.department ?? null,
    settings,
    db,
  };
}

export async function requireEntreprisePulse() {
  const access = await resolveEntrepriseAssistantAccess();
  if (!access.ok) return { ok: false as const, status: access.status, error: access.error };
  const settings = await loadPulseSettings(access.organizationId);
  return { ok: true as const, ...access, settings };
}

export async function requireSuperPulse() {
  if (!(await isSuperAdmin())) return false;
  return true;
}
