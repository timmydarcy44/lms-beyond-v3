/** Compte entreprise sans abonnement SaaS : RH, LMS et recrutement verrouillés. */

/** Inscriptions à partir de cette date : verrouillées tant qu’il n’y a pas d’offre / flag. */
export const SAAS_LOCK_CUTOFF_ISO = "2026-12-13T00:00:00.000Z";

export const SAAS_MODULE_FEATURE_KEYS = {
  rh: "beyond_rh",
  learning: "beyond_lms",
  recruitment: "beyond_connect",
} as const;

export type SaasModuleFlags = {
  rh: boolean;
  learning: boolean;
  recruitment: boolean;
};

export type SaasFeatureInput =
  | Record<string, boolean | null | undefined>
  | Array<{ feature_key?: string | null; is_enabled?: boolean | null } | string>
  | null
  | undefined;

function featureFlagMap(features: SaasFeatureInput): Map<string, boolean> {
  const map = new Map<string, boolean>();
  if (!features) return map;
  if (Array.isArray(features)) {
    for (const row of features) {
      if (typeof row === "string") {
        const key = row.trim().toLowerCase();
        if (key) map.set(key, true);
        continue;
      }
      const key = String(row?.feature_key ?? "").trim().toLowerCase();
      if (!key) continue;
      map.set(key, Boolean(row?.is_enabled));
    }
    return map;
  }
  for (const [key, value] of Object.entries(features)) {
    const normalized = key.trim().toLowerCase();
    if (normalized) map.set(normalized, Boolean(value));
  }
  return map;
}

function isPostCutoff(createdAt?: string | null): boolean {
  const created = createdAt ? Date.parse(createdAt) : NaN;
  return Number.isFinite(created) && created >= Date.parse(SAAS_LOCK_CUTOFF_ISO);
}

function hasLegacyFullAccess(input: {
  saas_access?: boolean | null;
  edge_offer?: string | null;
  created_at?: string | null;
}): boolean {
  const offer = String(input.edge_offer ?? "").trim().toLowerCase();
  if (offer === "skills" || offer === "learning" || offer === "learning-plus") return true;
  if (isPostCutoff(input.created_at)) return false;
  if (input.saas_access === false) return false;
  return true;
}

export function resolveSaasModules(input: {
  saas_access?: boolean | null;
  edge_offer?: string | null;
  created_at?: string | null;
  super_admin_preview?: boolean;
  features?: SaasFeatureInput;
}): SaasModuleFlags {
  if (input.super_admin_preview) {
    return { rh: true, learning: true, recruitment: true };
  }
  const flags = featureFlagMap(input.features);
  const fallback = hasLegacyFullAccess(input);
  const dashboardKeys = Object.values(SAAS_MODULE_FEATURE_KEYS);
  const superHasOpinion = dashboardKeys.some((key) => flags.has(key));
  const trialRecruitment = !fallback && !superHasOpinion;
  // Un interrupteur Super (même « off ») ferme les autres produits non posés.
  // Sinon un compte legacy reste ouvert sur LMS / Recrutement alors que Super les affiche coupés.
  const unset = superHasOpinion ? false : fallback;
  const flag = (key: string, whenUnset: boolean) => (flags.has(key) ? Boolean(flags.get(key)) : whenUnset);
  return {
    rh: flag(SAAS_MODULE_FEATURE_KEYS.rh, unset),
    learning: flag(SAAS_MODULE_FEATURE_KEYS.learning, unset),
    recruitment: flag(
      SAAS_MODULE_FEATURE_KEYS.recruitment,
      superHasOpinion ? false : fallback || trialRecruitment,
    ),
  };
}

export function orgHasSaasAccess(input: {
  saas_access?: boolean | null;
  edge_offer?: string | null;
  created_at?: string | null;
  super_admin_preview?: boolean;
  features?: SaasFeatureInput;
}): boolean {
  if (input.super_admin_preview) return true;
  const flags = featureFlagMap(input.features);
  const keys = Object.values(SAAS_MODULE_FEATURE_KEYS);
  if (keys.some((key) => flags.get(key) === true)) return true;
  if (keys.some((key) => flags.has(key))) return false;
  return hasLegacyFullAccess(input);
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

function pathMatches(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

const ALWAYS_ALLOWED = [
  "/dashboard/entreprise/abonnement",
  "/dashboard/entreprise/compte",
  "/dashboard/entreprise/parametres",
  "/dashboard/entreprise/aide",
  "/dashboard/entreprise/reclamation",
  "/dashboard/entreprise/signalement",
  "/dashboard/entreprise/messages",
  "/dashboard/entreprise/salaries",
  "/dashboard/entreprise/formations/demander",
  "/dashboard/entreprise/formations/demander-surmesure",
  "/dashboard/entreprise/formations/suivi",
  "/dashboard/entreprise/formations/propositions",
  "/dashboard/entreprise/formations/documents",
];

const RH_PATHS = [
  "/dashboard/entreprise/metiers",
  "/dashboard/entreprise/besoins-competences",
  "/dashboard/entreprise/equipe-insight",
  "/dashboard/entreprise/pulse",
  "/dashboard/entreprise/statistiques",
  "/dashboard/entreprise/badges",
  "/dashboard/entreprise/tuteurs",
];

const LMS_PATHS = [
  "/dashboard/entreprise/formations/creer",
  "/dashboard/entreprise/formations/catalogue",
  "/dashboard/entreprise/formations/gerer",
  "/dashboard/entreprise/formations/parcours",
];

const RECRUITMENT_PATHS = [
  "/dashboard/entreprise/offres",
  "/dashboard/entreprise/talents",
  "/dashboard/entreprise/matchs",
  "/dashboard/entreprise/radar",
];

/** Routes autorisées sans abonnement : accueil, 3 collègues, offres, canal « Avec Byound », compte. */
export function isSaasLockedAllowedPath(pathname: string, modules?: SaasModuleFlags | null): boolean {
  if (isExactEntrepriseHome(pathname)) return true;
  if (pathMatches(pathname, ALWAYS_ALLOWED)) return true;

  if (modules) {
    if (modules.rh && modules.learning && modules.recruitment) return true;
    if (pathMatches(pathname, RH_PATHS)) return modules.rh;
    if (pathMatches(pathname, LMS_PATHS)) return modules.learning;
    if (pathMatches(pathname, RECRUITMENT_PATHS)) return modules.recruitment;
    return false;
  }

  return pathMatches(pathname, ["/dashboard/entreprise/offres"]);
}
