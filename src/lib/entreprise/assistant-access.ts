import { isByoundBusinessManager } from "@/lib/auth/byound-business-manager";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import { getCurrentProfileWithAccess } from "@/lib/auth/profile";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { readImpersonationContext } from "@/lib/control/session";
import { EDGEBS_ORG_ID } from "@/lib/entreprise/edgebs-demo-data";

/** Rôles RH entreprise autorisés (exclut admin plateforme / super_admin). */
const MANAGER_ROLES = new Set(["entreprise", "admin_hr", "rh", "manager", "admin"]);

export type EntrepriseAssistantAccess =
  | { ok: true; userId: string; organizationId: string; email: string | null }
  | { ok: false; error: string; status: 401 | 403; redirect?: string };

/** profiles.company_id = organizations.id (organization_id métier). */
export async function resolveEntrepriseAssistantAccess(): Promise<EntrepriseAssistantAccess> {
  const { user, profile } = await getCurrentProfileWithAccess();
  if (!user?.id || !profile) {
    return { ok: false, error: "Non authentifié", status: 401 };
  }

  const managerEmail = user.email ?? profile.email ?? null;

  // Staff « Voir comme le client » — avant EdgeBS / super-admin redirect
  const impersonation = await readImpersonationContext();
  if (impersonation && !impersonation.expired && impersonation.staffId === user.id) {
    if (isJadeDemoEmail(managerEmail) || !(await isSuperAdmin())) {
      return { ok: false, error: "Session d'accompagnement refusée", status: 403 };
    }
    return {
      ok: true,
      userId: user.id,
      organizationId: impersonation.orgId,
      email: managerEmail,
    };
  }

  if (isJadeDemoEmail(managerEmail)) {
    return { ok: true, userId: user.id, organizationId: EDGEBS_ORG_ID, email: managerEmail };
  }
  if (isByoundBusinessManager(managerEmail)) {
    return { ok: true, userId: user.id, organizationId: EDGEBS_ORG_ID, email: managerEmail };
  }

  if (await isSuperAdmin()) {
    return {
      ok: false,
      error: "Les super-admins utilisent l'assistant CRM sur /super, pas le dashboard entreprise.",
      status: 403,
      redirect: "/super",
    };
  }

  const role = String(profile.role ?? "").toLowerCase();
  const roleType = String(profile.role_type ?? "").toLowerCase();

  if (role === "super_admin" || roleType === "super_admin") {
    return {
      ok: false,
      error: "Accès réservé aux responsables RH entreprise.",
      status: 403,
      redirect: "/super",
    };
  }

  if (!MANAGER_ROLES.has(role) && !MANAGER_ROLES.has(roleType) && roleType !== "entreprise") {
    return { ok: false, error: "Accès réservé aux managers RH", status: 403 };
  }

  const organizationId = profile.company_id?.trim() || null;
  if (!organizationId) {
    return {
      ok: false,
      error: "Organisation non configurée sur votre profil (company_id manquant).",
      status: 403,
    };
  }

  return { ok: true, userId: user.id, organizationId, email: managerEmail };
}

/** Refuse les tentatives explicites d'accès à une autre organisation. */
export function rejectsCrossOrganizationRequest(message: string, ownOrgId: string): boolean {
  const lower = message.toLowerCase();
  if (/org\s*b\b|organisation\s*b\b|orga\s*b\b/.test(lower)) return true;

  const uuidRe =
    /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
  for (const match of message.matchAll(uuidRe)) {
    if (match[0].toLowerCase() !== ownOrgId.toLowerCase()) return true;
  }
  return false;
}
