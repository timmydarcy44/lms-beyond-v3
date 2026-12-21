/** Compte entreprise sans abonnement SaaS : RH, LMS et recrutement verrouillés. */

/** Inscriptions à partir de cette date : essai 30 jours, puis verrouillage. */
export const SAAS_LOCK_CUTOFF_ISO = "2026-12-13T00:00:00.000Z";

export const SAAS_TRIAL_DAYS = 30;

/** Au-delà, `trial_ends_at` est un accès offert, pas l’essai self-serve (FOMO + 25 collab.). */
export const SAAS_COMPLIMENTARY_MIN_DAYS = 180;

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

export type SaasAccessInput = {
  saas_access?: boolean | null;
  edge_offer?: string | null;
  created_at?: string | null;
  trial_ends_at?: string | null;
  super_admin_preview?: boolean;
  features?: SaasFeatureInput;
  /** Tests uniquement. */
  now?: number;
};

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

function clock(input: SaasAccessInput) {
  return typeof input.now === "number" ? input.now : Date.now();
}

function isPostCutoff(createdAt?: string | null): boolean {
  const created = createdAt ? Date.parse(createdAt) : NaN;
  return Number.isFinite(created) && created >= Date.parse(SAAS_LOCK_CUTOFF_ISO);
}

function hasPaidOffer(edgeOffer?: string | null): boolean {
  const offer = String(edgeOffer ?? "").trim().toLowerCase();
  return offer === "skills" || offer === "learning" || offer === "learning-plus";
}

function superHasDashboardOpinion(features: SaasFeatureInput): boolean {
  const flags = featureFlagMap(features);
  return Object.values(SAAS_MODULE_FEATURE_KEYS).some((key) => flags.has(key));
}

function superOpenedAnyModule(features: SaasFeatureInput): boolean {
  const flags = featureFlagMap(features);
  return Object.values(SAAS_MODULE_FEATURE_KEYS).some((key) => flags.get(key) === true);
}

export function saasTrialEndsAtMs(input: SaasAccessInput): number | null {
  if (input.trial_ends_at) {
    const end = Date.parse(input.trial_ends_at);
    return Number.isFinite(end) ? end : null;
  }
  const cutoff = Date.parse(SAAS_LOCK_CUTOFF_ISO);
  const created = input.created_at ? Date.parse(input.created_at) : NaN;
  const start = Number.isFinite(created) && created > cutoff ? created : cutoff;
  return start + SAAS_TRIAL_DAYS * 24 * 60 * 60 * 1000;
}

function trialSpanMs(input: SaasAccessInput): number | null {
  if (!input.trial_ends_at) return null;
  const end = Date.parse(input.trial_ends_at);
  if (!Number.isFinite(end)) return null;
  const created = input.created_at ? Date.parse(input.created_at) : NaN;
  const start = Number.isFinite(created) ? created : Date.parse(SAAS_LOCK_CUTOFF_ISO);
  return end - start;
}

/** Plateforme offerte (ex. PPS 1 an) : pas de barre d’essai, pas de plafond 25. */
export function isSaasComplimentaryGrant(input: SaasAccessInput): boolean {
  const span = trialSpanMs(input);
  if (span == null) return false;
  return span >= SAAS_COMPLIMENTARY_MIN_DAYS * 24 * 60 * 60 * 1000;
}

export function isSaasComplimentaryGrantActive(input: SaasAccessInput): boolean {
  if (!isSaasComplimentaryGrant(input)) return false;
  const end = saasTrialEndsAtMs(input);
  return end != null && end > clock(input);
}

/** Fenêtre d’essai 30 jours. Un compte client / un aperçu Super ne l’annule pas. */
export function isSaasTrialWindowOpen(input: SaasAccessInput): boolean {
  if (isSaasComplimentaryGrant(input)) return isSaasComplimentaryGrantActive(input);
  const end = saasTrialEndsAtMs(input);
  if (end == null || end <= clock(input)) return false;
  if (input.trial_ends_at) return true;
  if (hasPaidOffer(input.edge_offer)) return false;
  return true;
}

/** Chip d’essai dans la sidebar : fenêtre 30 jours, pas un accès offert (PPS). */
export function shouldShowSaasTrialHint(input: SaasAccessInput): boolean {
  if (isSaasComplimentaryGrant(input)) return false;
  return isSaasTrialWindowOpen(input);
}

/** Plafond 25 collab. : essai unpaid self-serve, sans produit déjà ouvert depuis Super. */
export function isSaasTrialActive(input: SaasAccessInput): boolean {
  if (isSaasComplimentaryGrant(input)) return false;
  if (superOpenedAnyModule(input.features)) return false;
  if (hasPaidOffer(input.edge_offer)) return false;
  if (!isPostCutoff(input.created_at) && !input.trial_ends_at) return false;
  return isSaasTrialWindowOpen(input);
}

export type SaasTrialCountdown = {
  remainingMs: number;
  days: number;
  hours: number;
  minutes: number;
  headline: string;
  urgent: boolean;
};

function pluralFr(n: number, one: string, many: string) {
  return `${n}\u00a0${n === 1 ? one : many}`;
}

export function saasTrialCountdown(endsAtMs: number, now: number): SaasTrialCountdown | null {
  const remainingMs = endsAtMs - now;
  if (!Number.isFinite(endsAtMs) || remainingMs <= 0) return null;
  const totalMinutes = Math.max(1, Math.floor(remainingMs / 60_000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  let headline: string;
  if (days >= 2) {
    headline = `Il vous reste ${pluralFr(days, "jour", "jours")} d’essai`;
  } else if (days === 1) {
    headline = hours > 0 ? `Il vous reste 1 jour et ${pluralFr(hours, "heure", "heures")}` : "Dernier jour d’essai";
  } else if (hours >= 2) {
    headline = `Il vous reste ${pluralFr(hours, "heure", "heures")} d’essai`;
  } else if (hours === 1) {
    headline = `Il vous reste 1 heure et ${pluralFr(Math.max(minutes, 1), "minute", "minutes")}`;
  } else {
    headline = `Il vous reste ${pluralFr(Math.max(minutes, 1), "minute", "minutes")} d’essai`;
  }
  return { remainingMs, days, hours, minutes, headline, urgent: remainingMs < 3 * 24 * 60 * 60 * 1000 };
}

function hasLegacyFullAccess(input: SaasAccessInput): boolean {
  if (hasPaidOffer(input.edge_offer)) return true;
  if (isSaasComplimentaryGrant(input)) return isSaasComplimentaryGrantActive(input);
  if (isPostCutoff(input.created_at)) return false;
  if (input.saas_access === false) return false;
  return true;
}

export function resolveSaasModules(input: SaasAccessInput): SaasModuleFlags {
  if (input.super_admin_preview) {
    return { rh: true, learning: true, recruitment: true };
  }
  const flags = featureFlagMap(input.features);
  const fallback = hasLegacyFullAccess(input) || isSaasTrialActive(input);
  const superHasOpinion = superHasDashboardOpinion(input.features);
  const unset = superHasOpinion ? false : fallback;
  const flag = (key: string, whenUnset: boolean) => (flags.has(key) ? Boolean(flags.get(key)) : whenUnset);
  return {
    rh: flag(SAAS_MODULE_FEATURE_KEYS.rh, unset),
    learning: flag(SAAS_MODULE_FEATURE_KEYS.learning, unset),
    recruitment: flag(SAAS_MODULE_FEATURE_KEYS.recruitment, unset),
  };
}

export function saasAccessFromOrganisation(
  org:
    | {
        saas_access?: boolean | null;
        edge_offer?: string | null;
        created_at?: string | null;
        trial_ends_at?: string | null;
        saas_features?: SaasFeatureInput;
      }
    | null
    | undefined,
  extra?: { super_admin_preview?: boolean; features?: SaasFeatureInput },
): SaasAccessInput {
  return {
    saas_access: org?.saas_access,
    edge_offer: org?.edge_offer,
    created_at: org?.created_at,
    trial_ends_at: org?.trial_ends_at,
    super_admin_preview: extra?.super_admin_preview,
    features: extra?.features ?? org?.saas_features,
  };
}

export function orgHasSaasAccess(input: SaasAccessInput): boolean {
  if (input.super_admin_preview) return true;
  if (isSaasComplimentaryGrantActive(input)) return true;
  const flags = featureFlagMap(input.features);
  const keys = Object.values(SAAS_MODULE_FEATURE_KEYS);
  if (keys.some((key) => flags.get(key) === true)) return true;
  if (keys.some((key) => flags.has(key))) return false;
  if (hasLegacyFullAccess(input)) return true;
  return isSaasTrialActive(input);
}

/** Plafond d’invitations pendant l’essai unpaid — pas après paiement / flags Super. */
export function saasTrialSeatLimitApplies(input: SaasAccessInput): boolean {
  return isSaasTrialActive(input);
}

export const SAAS_LOCK_HOME = "/dashboard/entreprise";

/** Page tarifs (configurateur) pour un onglet cadenassé. */
export const SAAS_SUBSCRIBE_HREF = "/tarifs#configurateur";

export function navHrefWithSaasLock(href: string, lock?: boolean) {
  return lock ? SAAS_SUBSCRIBE_HREF : href;
}

/** Essai self-serve : 25 collaborateurs pour vivre le produit, pas toute l’entreprise. */
export const SAAS_TRIAL_COLLABORATOR_LIMIT = 25;
export const SAAS_TRIAL_LIMIT_MESSAGE =
  "Pendant l’essai d’un mois, vous pouvez inviter jusqu’à 25 collaborateurs. L’abonnement lève cette limite.";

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
  "/dashboard/entreprise/pilotage",
  "/dashboard/entreprise/formations/propositions",
  "/dashboard/entreprise/formations/documents",
];

/** Fiches métier : incluses dans l’essai 30 jours (avec l’équipe). */
const METIER_PATHS = [
  "/dashboard/entreprise/metiers",
  "/dashboard/entreprise/besoins-competences",
];

const RH_PATHS = [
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

/** Routes autorisées sans abonnement : accueil, équipe, canal « Avec Byound », compte. */
export function isSaasLockedAllowedPath(
  pathname: string,
  modules?: SaasModuleFlags | null,
  trialWindowOpen?: boolean,
): boolean {
  if (isExactEntrepriseHome(pathname)) return true;
  if (pathMatches(pathname, ALWAYS_ALLOWED)) return true;
  if (trialWindowOpen && pathMatches(pathname, METIER_PATHS)) return true;

  if (modules) {
    if (modules.rh && modules.learning && modules.recruitment) return true;
    if (pathMatches(pathname, METIER_PATHS)) return modules.rh;
    if (pathMatches(pathname, RH_PATHS)) return modules.rh;
    if (pathMatches(pathname, LMS_PATHS)) return modules.learning;
    if (pathMatches(pathname, RECRUITMENT_PATHS)) return modules.recruitment;
    return false;
  }

  return pathMatches(pathname, ["/dashboard/entreprise/offres"]);
}
