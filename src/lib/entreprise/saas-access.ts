/** Compte entreprise sans abonnement SaaS : RH, LMS et recrutement verrouillés. */

/** Inscriptions à partir de cette date : verrouillées tant qu’il n’y a pas d’offre / flag. */
export const SAAS_LOCK_CUTOFF_ISO = "2026-12-13T00:00:00.000Z";

export function orgHasSaasAccess(input: {
  saas_access?: boolean | null;
  edge_offer?: string | null;
  created_at?: string | null;
  super_admin_preview?: boolean;
}): boolean {
  if (input.super_admin_preview) return true;
  const offer = String(input.edge_offer ?? "").trim().toLowerCase();
  if (offer === "skills" || offer === "learning" || offer === "learning-plus") return true;
  const created = input.created_at ? Date.parse(input.created_at) : NaN;
  if (Number.isFinite(created) && created >= Date.parse(SAAS_LOCK_CUTOFF_ISO)) return false;
  if (input.saas_access === false) return false;
  return true;
}

export const SAAS_LOCK_HOME = "/dashboard/entreprise";

/** Page tarifs (configurateur) pour un onglet cadenassé. */
export const SAAS_SUBSCRIBE_HREF = "/tarifs#configurateur";

export function navHrefWithSaasLock(href: string, lock?: boolean) {
  return lock ? SAAS_SUBSCRIBE_HREF : href;
}

/** Essai self-serve : 3 collègues (RH / Manager) pour les tests. */
export const SAAS_TRIAL_COLLABORATOR_LIMIT = 3;
export const SAAS_TRIAL_LIMIT_MESSAGE =
  "Sans abonnement, vous pouvez inviter jusqu’à 3 collègues (RH ou Manager) pour les tests.";

function isExactEntrepriseHome(pathname: string): boolean {
  return pathname === "/dashboard/entreprise" || pathname === "/dashboard/entreprise/";
}

/** Routes autorisées sans abonnement : accueil, 3 collègues, offres, canal « Avec Byound », compte. */
export function isSaasLockedAllowedPath(pathname: string): boolean {
  if (isExactEntrepriseHome(pathname)) return true;
  const allowed = [
    "/dashboard/entreprise/abonnement",
    "/dashboard/entreprise/compte",
    "/dashboard/entreprise/parametres",
    "/dashboard/entreprise/aide",
    "/dashboard/entreprise/reclamation",
    "/dashboard/entreprise/signalement",
    "/dashboard/entreprise/messages",
    "/dashboard/entreprise/salaries",
    "/dashboard/entreprise/offres",
    "/dashboard/entreprise/formations/demander",
    "/dashboard/entreprise/formations/demander-surmesure",
    "/dashboard/entreprise/formations/suivi",
    "/dashboard/entreprise/formations/propositions",
    "/dashboard/entreprise/formations/documents",
  ];
  return allowed.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
