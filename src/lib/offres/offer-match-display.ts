/**
 * Affichage matching apprenant.
 *
 * Le score lui-même est calculé dans `scoreFromParts` — **ne pas changer les
 * poids** (compétences 60, ville 20, cursus 20) : les classements existants
 * doivent rester identiques.
 */

export const MATCH_GREEN = "#6BE39B";
export const MATCH_VIOLET = "#6E5BFF";
export const MATCH_AMBER = "#F2CF6B";

export type OfferContractFilter = "toutes" | "alternance" | "cdi" | "cdd" | "stage" | "sauvegardees";
export type OfferSort = "matching" | "recentes" | "proches";

export type LearnerOfferDto = {
  slug: string;
  title: string;
  city: string;
  contractType: string;
  duration: string;
  startLabel: string;
  sector: string;
  cursus: string;
  companyLabel: string;
  publishedAt: string;
  isNew: boolean;
  match: number;
  have: string[];
  need: string[];
  skills_have: number;
  skills_total: number;
  same_city: boolean;
  cursus_compatible: boolean;
  saved: boolean;
  href: string;
  applyHref: string;
};

export type NextTierDto = {
  palier: number;
  count: number;
  skills: string[];
  title: string;
  city: string;
  match: number;
};

export function matchColor(percent: number): string {
  if (percent >= 70) return MATCH_GREEN;
  if (percent >= 40) return MATCH_VIOLET;
  return MATCH_AMBER;
}

/**
 * Poids historiques : compétences 60 / ville 20 / cursus 20, normalisés par
 * le poids total (100 si l’offre a des compétences, 40 sinon).
 */
export function scoreFromParts(parts: {
  skillsHave: number;
  skillsTotal: number;
  sameCity: boolean;
  cursusCompatible: boolean;
}): number {
  let points = 0;
  let weight = 0;
  if (parts.skillsTotal > 0) {
    weight += 60;
    points += (parts.skillsHave / parts.skillsTotal) * 60;
  }
  weight += 20;
  if (parts.sameCity) points += 20;
  weight += 20;
  if (parts.cursusCompatible) points += 20;
  if (!weight) return 0;
  return Math.min(100, Math.max(0, Math.round((points / weight) * 100)));
}

/**
 * Combien de compétences `need` il faut encore prouver pour **dépasser** le
 * palier suivant (60 %, puis 70 %), ville et cursus inchangés.
 * `null` si le meilleur match est déjà ≥ 70 %, s’il n’y a pas de compétences
 * à prouver, ou si le palier n’est pas atteignable (chiffre alors masqué).
 */
export function computeNextTier(best: {
  match: number;
  title: string;
  city: string;
  have: string[];
  need: string[];
  skills_have: number;
  skills_total: number;
  same_city: boolean;
  cursus_compatible: boolean;
}): NextTierDto | null {
  if (best.match >= 70) return null;
  if (best.skills_total <= 0 || best.need.length === 0) return null;
  const palier = best.match < 60 ? 60 : 70;
  for (let count = 1; count <= best.need.length; count += 1) {
    const score = scoreFromParts({
      skillsHave: Math.min(best.skills_total, best.skills_have + count),
      skillsTotal: best.skills_total,
      sameCity: best.same_city,
      cursusCompatible: best.cursus_compatible,
    });
    if (score > palier) {
      return {
        palier,
        count,
        skills: best.need.slice(0, count),
        title: best.title,
        city: best.city,
        match: best.match,
      };
    }
  }
  return null;
}

export function contractBucket(contractType: string): OfferContractFilter | null {
  const value = contractType.toLowerCase();
  if (/alternance|apprentissage/.test(value)) return "alternance";
  if (/\bcdi\b/.test(value)) return "cdi";
  if (/\bcdd\b/.test(value)) return "cdd";
  if (/stage|internship/.test(value)) return "stage";
  return null;
}

export function isOfferNew(publishedAt: string, now = Date.now()): boolean {
  const then = new Date(publishedAt).getTime();
  if (!Number.isFinite(then)) return false;
  return now - then < 7 * 86_400_000;
}

export function proveSkillHref(skill?: string): string {
  const base = "/dashboard/apprenant/skills/prove";
  const trimmed = skill?.trim();
  if (!trimmed) return base;
  return `${base}?skill=${encodeURIComponent(trimmed)}`;
}

export function companyLabel(confidential: boolean, name?: string | null, sector?: string | null): string {
  if (confidential || !name?.trim()) return "Entreprise partenaire";
  const cleanSector = sector?.trim() && sector !== "Secteur non précisé" ? sector.trim() : "";
  return cleanSector ? `${name.trim()} · ${cleanSector}` : name.trim();
}
