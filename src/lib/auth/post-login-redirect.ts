/**
 * Redirection post-login à partir de `profiles.role` (string simple).
 * Prioritaire sur les heuristiques multi-espaces pour les rôles métier connus.
 */

import { isSuperAdminEmailAllowlisted } from "@/lib/auth/super-admin-email-allowlist";
import { resolveJessicaPostLoginDestination } from "@/lib/jessica-contentin/studio-config";

const normalize = (value: unknown) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");

/** Rôle normalisé → chemin de destination */
export const PROFILE_ROLE_DESTINATIONS: Record<string, string> = {
  super_admin: "/super",
  admin_hr: "/dashboard/entreprise",
  manager: "/dashboard/entreprise",
  rh: "/dashboard/entreprise",
  entreprise: "/dashboard/entreprise",
  client: "/dashboard/entreprise",
  particulier: "/dashboard/apprenant/profil-comportemental",
  learner: "/dashboard/apprenant/profil-comportemental",
  apprenant: "/dashboard/apprenant/profil-comportemental",
  student: "/dashboard/apprenant/profil-comportemental",
  salarie: "/dashboard/salarie",
  collaborateur: "/dashboard/salarie",
  employee: "/dashboard/salarie",
  collaborator: "/dashboard/salarie",
  tuteur: "/dashboard/tuteur",
  tutor: "/dashboard/tuteur",
  ecole: "/dashboard/ecole",
  gestionnaire_ecole: "/dashboard/ecole",
  establishment: "/dashboard/ecole",
  formateur: "/dashboard/formateur",
  instructor: "/dashboard/formateur",
  mentor: "/dashboard/formateur",
  expert: "/dashboard/expert",
  praticien_bct: "/dashboard/praticien",
  praticien: "/dashboard/praticien",
  care_patient: "/dashboard/patient",
  patient: "/dashboard/patient",
  club: "/dashboard/club",
  partenaire: "/dashboard/partenaire",
  demo: "/dashboard/apprenant",
};

/**
 * Retourne la destination pour un rôle profil, ou `null` si non reconnu.
 */
export function resolveDestinationFromProfileRole(
  role: string | null | undefined,
): string | null {
  const key = normalize(role);
  if (!key) return null;
  return PROFILE_ROLE_DESTINATIONS[key] ?? null;
}

/**
 * Lit `profiles.role` puis `profiles.role_type` (secours).
 */
export function resolveDestinationFromProfile(
  profile: {
    role?: string | null;
    role_type?: string | null;
    email?: string | null;
    company_id?: string | null;
  } | null,
): string | null {
  if (!profile) return null;
  const jessicaDest = resolveJessicaPostLoginDestination(profile.email);
  if (jessicaDest) return jessicaDest;
  if (isSuperAdminEmailAllowlisted(profile.email)) return "/super";

  const roleDest = resolveDestinationFromProfileRole(profile.role);
  const roleTypeDest = resolveDestinationFromProfileRole(profile.role_type);
  const isB2bHr =
    ["admin_hr", "entreprise", "rh", "client"].includes(normalize(profile.role_type)) ||
    Boolean(profile.company_id && normalize(profile.role) === "admin" && !["ecole", "gestionnaire_ecole"].includes(normalize(profile.role_type)));
  if (isB2bHr) return "/dashboard/entreprise";
  const genericLearnerRole =
    (roleDest === "/dashboard/apprenant" ||
      roleDest === "/dashboard/apprenant/profil-comportemental") &&
    ["learner", "student", "apprenant"].includes(normalize(profile.role));

  if (roleTypeDest === "/dashboard/salarie" && genericLearnerRole && profile.company_id) {
    return roleTypeDest;
  }

  return roleDest ?? roleTypeDest;
}

export function isKnownProfileRole(role: string | null | undefined): boolean {
  return resolveDestinationFromProfileRole(role) !== null;
}

export function isCarePatientAccount(
  role: string | null | undefined,
  roleType?: string | null,
): boolean {
  const keys = [role, roleType].map(normalize);
  return keys.includes("care_patient") || keys.includes("patient");
}
