/** Compte entreprise sans abonnement SaaS : RH, LMS et recrutement verrouillés. */

export function orgHasSaasAccess(input: {
  saas_access?: boolean | null;
  edge_offer?: string | null;
  super_admin_preview?: boolean;
}): boolean {
  if (input.super_admin_preview) return true;
  const offer = String(input.edge_offer ?? "").trim().toLowerCase();
  if (offer === "skills" || offer === "learning" || offer === "learning-plus") return true;
  if (input.saas_access === false) return false;
  return true;
}

export const SAAS_LOCK_HOME = "/dashboard/entreprise/abonnement";

/** Routes autorisées sans abonnement (compte, organisme de formation, tarifs). */
export function isSaasLockedAllowedPath(pathname: string): boolean {
  const allowed = [
    "/dashboard/entreprise/abonnement",
    "/dashboard/entreprise/compte",
    "/dashboard/entreprise/parametres",
    "/dashboard/entreprise/aide",
    "/dashboard/entreprise/reclamation",
    "/dashboard/entreprise/signalement",
    "/dashboard/entreprise/messages",
    "/dashboard/entreprise/formations/demander",
    "/dashboard/entreprise/formations/demander-surmesure",
    "/dashboard/entreprise/formations/suivi",
    "/dashboard/entreprise/formations/propositions",
    "/dashboard/entreprise/formations/documents",
  ];
  return allowed.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
