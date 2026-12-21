import { isByoundBusinessManager } from "@/lib/auth/byound-business-manager";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import { isUniversalAdminRole } from "@/lib/auth/is-admin-role";
import { readImpersonationContext } from "@/lib/control/session";
import { EDGEBS_ORG_ID } from "@/lib/entreprise/edgebs-demo-data";
import { resolveEnterpriseViewerDisplay } from "@/lib/entreprise/resolve-viewer-display";
import { ORGANISATION_OVERVIEW_SELECTS } from "@/lib/entreprise/organisation-overview-selects";
import { createSupabaseServerClient, getServiceRoleClient } from "@/lib/supabase/server";

const MANAGER_ROLES = new Set(["entreprise", "admin_hr", "rh", "manager", "admin"]);

export type EntrepriseOverviewAccess =
  | {
      ok: true;
      userId: string;
      organizationId: string;
      viewer: {
        email: string | null;
        prenom: string | null;
        nom: string | null;
      };
      impersonationMode?: "read" | "write";
      impersonationSessionId?: string;
    }
  | {
      ok: true;
      superAdminPreview: true;
      userId: string;
      viewer: {
        email: string | null;
        prenom: string | null;
        nom: string | null;
      };
    }
  | {
      ok: true;
      configurationRequired: true;
      userId: string;
      viewer: {
        email: string | null;
        prenom: string | null;
        nom: string | null;
      };
    }
  | { ok: false; error: string; status: 401 | 403 };

function isSuperAdminProfile(profile: { role?: string | null; role_type?: string | null }) {
  const role = String(profile.role ?? "").toLowerCase();
  const roleType = String(profile.role_type ?? "").toLowerCase();
  return isUniversalAdminRole(role) || role === "super_admin" || roleType === "super_admin";
}

function canAccessEntrepriseDashboard(profile: {
  role?: string | null;
  role_type?: string | null;
  company_id?: string | null;
}) {
  if (isSuperAdminProfile(profile)) return true;
  const role = String(profile.role ?? "").toLowerCase();
  const roleType = String(profile.role_type ?? "").toLowerCase();
  if (MANAGER_ROLES.has(role) || MANAGER_ROLES.has(roleType)) return true;
  if (roleType === "entreprise") return true;
  return false;
}

export async function resolveEntrepriseOverviewAccess(): Promise<EntrepriseOverviewAccess> {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return { ok: false, error: "Configuration Supabase manquante", status: 401 };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user?.id) {
    return { ok: false, error: "Non authentifié", status: 401 };
  }

  const db = getServiceRoleClient() ?? supabase;
  const { data: profileRow, error: profileError } = await db
    .from("profiles")
    .select("first_name, last_name, full_name, email, company_id, role, role_type")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("[entreprise/overview] profile", profileError);
    return { ok: false, error: "Impossible de lire le profil", status: 401 };
  }

  const profile = profileRow as {
    first_name?: string | null;
    last_name?: string | null;
    full_name?: string | null;
    email?: string | null;
    company_id?: string | null;
    role?: string | null;
    role_type?: string | null;
  } | null;

  if (!profile) {
    return { ok: false, error: "Profil introuvable", status: 401 };
  }

  const jadeEmail = user.email ?? profile.email ?? null;
  const impersonation = await readImpersonationContext();
  if (impersonation) {
    if (isJadeDemoEmail(jadeEmail) || impersonation.staffId !== user.id || impersonation.expired || !(await isSuperAdmin())) {
      return { ok: false, error: "Session d'accompagnement refusée", status: 403 };
    }
    const viewerResolved = resolveEnterpriseViewerDisplay(
      profile,
      user.email,
      user.user_metadata as Record<string, unknown>,
    );
    return {
      ok: true,
      userId: user.id,
      organizationId: impersonation.orgId,
      viewer: { email: viewerResolved.email, prenom: viewerResolved.prenom, nom: viewerResolved.nom },
      impersonationMode: impersonation.mode,
      impersonationSessionId: impersonation.sid,
    };
  }
  if (isJadeDemoEmail(jadeEmail)) {
    return {
      ok: true,
      userId: user.id,
      organizationId: EDGEBS_ORG_ID,
      viewer: { email: jadeEmail, prenom: "Jade", nom: "Martin" },
    };
  }

  if (!canAccessEntrepriseDashboard(profile)) {
    const service = getServiceRoleClient();
    if (service) {
      const { data: membership } = await service
        .from("org_memberships")
        .select("org_id, role")
        .eq("user_id", user.id)
        .in("role", ["admin", "manager", "admin_hr", "rh", "entreprise", "owner"])
        .limit(1)
        .maybeSingle();
      if (!membership?.org_id) {
        return { ok: false, error: "Accès réservé aux responsables RH entreprise", status: 403 };
      }
      const viewerResolved = resolveEnterpriseViewerDisplay(
        profile,
        user.email,
        user.user_metadata as Record<string, unknown>,
      );
      const viewer = {
        email: viewerResolved.email,
        prenom: viewerResolved.prenom,
        nom: viewerResolved.nom,
      };
      return { ok: true, userId: user.id, organizationId: String(membership.org_id), viewer };
    }
    return { ok: false, error: "Accès réservé aux responsables RH entreprise", status: 403 };
  }

  const viewerResolved = resolveEnterpriseViewerDisplay(
    profile,
    user.email,
    user.user_metadata as Record<string, unknown>,
  );
  const viewer = {
    email: viewerResolved.email,
    prenom: viewerResolved.prenom,
    nom: viewerResolved.nom,
  };

  const organizationId =
    isByoundBusinessManager(viewer.email) || isByoundBusinessManager(user.email)
      ? EDGEBS_ORG_ID
      : profile.company_id?.trim() || null;
  if (!organizationId) {
    if (isSuperAdminProfile(profile)) {
      return { ok: true, superAdminPreview: true, userId: user.id, viewer };
    }
    return { ok: true, configurationRequired: true, userId: user.id, viewer };
  }

  return { ok: true, userId: user.id, organizationId, viewer };
}

export function getEntrepriseOverviewServiceClient() {
  return getServiceRoleClient();
}

export type OrganisationOverviewRow = {
  id: string;
  name?: string | null;
  logo_url?: string | null;
  formation_only?: boolean | null;
  saas_access?: boolean | null;
  edge_offer?: string | null;
  created_at?: string | null;
  trial_ends_at?: string | null;
};

export { ORGANISATION_OVERVIEW_SELECTS };

function missingOrgColumn(message: string | undefined, code?: string) {
  return code === "42703" || /does not exist|schema cache/i.test(message ?? "");
}

export async function loadOrganisationOverviewRow(
  db: NonNullable<ReturnType<typeof getServiceRoleClient>>,
  orgId: string,
): Promise<{ data: OrganisationOverviewRow | null; error: { message: string; code?: string } | null }> {
  let lastError: { message: string; code?: string } | null = null;
  for (const columns of ORGANISATION_OVERVIEW_SELECTS) {
    const { data, error } = await db.from("organizations").select(columns).eq("id", orgId).maybeSingle();
    if (!error) return { data: (data as OrganisationOverviewRow | null) ?? null, error: null };
    lastError = { message: error.message, code: error.code };
    if (!missingOrgColumn(error.message, error.code)) return { data: null, error: lastError };
  }
  return { data: null, error: lastError };
}
