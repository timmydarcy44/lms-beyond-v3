/**
 * Ancienne grille Skills / Learning / Learning+ (9 / 15 / 20 € / collab.).
 * Catalogue public et calculs : `src/lib/edge-site/pricing`.
 * Conservé pour `organizations.edge_offer` et le calcul journée formation 1 500 € HT.
 */
import type { TrainingLevel } from "@/lib/edge-site/training-catalog";

export type EdgePlanId = "skills" | "learning" | "learning-plus";
export type EdgeBilling = "monthly" | "annual";

export type EdgePlan = {
  id: EdgePlanId;
  name: string;
  /** Prix HT / collaborateur / mois (mensuel). */
  unitMonthly: number;
  tagline: string;
  promise: string;
  includes: readonly string[];
  popular?: boolean;
  /** Dropdown formations (Byound Learning & Learning+). */
  formationsPicker?: boolean;
};

/** Remise annuelle : facturation mensuelle équivalente à −20 %. */
export const EDGE_ANNUAL_DISCOUNT = 0.2;

export const EDGE_SEATS_MIN = 1;
export const EDGE_SEATS_MAX = 500;
export const EDGE_SEATS_DEFAULT = 25;

/** Tarif formation : 1 500 € HT la journée. */
export const EDGE_FORMATIONATION_DAY_PRICE_HT = 1500;

/** Durée (jours) par niveau catalogue — alignée sur le catalog training. */
export const EDGE_FORMATIONATION_DAYS_BY_LEVEL: Record<TrainingLevel, number> = {
  1: 1,
  2: 1.5,
  3: 2,
  4: 2.5,
  5: 3,
};

export const EDGE_PLANS: readonly EdgePlan[] = [
  {
    id: "skills",
    name: "Byound Skills",
    unitMonthly: 9,
    tagline: "Pour cartographier, suivre et piloter les compétences.",
    promise: "Comprendre les compétences de l’entreprise et piloter leur évolution.",
    includes: [
      "3 tests collaborateurs",
      "Cartographie automatisée des compétences",
      "Bilans et recommandations automatisés",
      "Dashboard collaborateur",
      "Dashboard RH / entreprise",
      "Suivi des compétences",
      "Skills Wallet",
      "Open Badges",
      "Analytics de base",
    ],
  },
  {
    id: "learning",
    name: "Byound Learning",
    unitMonthly: 15,
    tagline: "Tout Byound Skills, avec en plus un véritable LMS.",
    promise: "Passer de l’identification des compétences au développement des compétences.",
    popular: true,
    formationsPicker: true,
    includes: [
      "Toutes les fonctionnalités Byound Skills",
      "LMS intégré",
      "Création de formations",
      "Import de contenus existants",
      "Création de parcours personnalisés",
      "Attribution des parcours par collaborateur, équipe, métier ou compétence",
      "Suivi de progression",
      "Quiz et évaluations",
      "Analytics learning",
      "Possibilité de construire vos propres parcours internes",
    ],
  },
  {
    id: "learning-plus",
    name: "Byound Learning+",
    unitMonthly: 20,
    tagline: "Tout Byound Learning, avec la bibliothèque Byound prête à l’emploi.",
    promise: "Diagnostiquer, recommander et former immédiatement, sans produire les contenus.",
    formationsPicker: true,
    includes: [
      "Toutes les fonctionnalités Byound Learning",
      "Bibliothèque Byound de microlearning",
      "Accès illimité aux micro-formations incluses",
      "Contenus courts et opérationnels",
      "Recommandations de modules selon les tests",
      "Parcours thématiques prêts à l’emploi",
      "Mélange contenus entreprise + Byound",
      "Nouveaux contenus ajoutés régulièrement",
    ],
  },
] as const;

export function edgeUnitPrice(unitMonthly: number, billing: EdgeBilling): number {
  if (billing === "annual") {
    return Math.round(unitMonthly * (1 - EDGE_ANNUAL_DISCOUNT) * 100) / 100;
  }
  return unitMonthly;
}

export function edgeMonthlyTotal(
  unitMonthly: number,
  seats: number,
  billing: EdgeBilling,
): number {
  return Math.round(edgeUnitPrice(unitMonthly, billing) * seats * 100) / 100;
}

export function edgeAnnualTotal(unitMonthly: number, seats: number): number {
  return Math.round(edgeMonthlyTotal(unitMonthly, seats, "annual") * 12 * 100) / 100;
}

export function edgeFormationDays(level: TrainingLevel): number {
  return EDGE_FORMATIONATION_DAYS_BY_LEVEL[level] ?? 1;
}

/** Prix HT d’une formation = jours × 1 500 €. */
export function edgeFormationPriceHt(level: TrainingLevel): number {
  return edgeFormationDays(level) * EDGE_FORMATIONATION_DAY_PRICE_HT;
}

/** Somme HT des formations sélectionnées (selon durée de chaque module). */
export function edgeFormationsTotalHt(
  modules: readonly { level: TrainingLevel }[],
): number {
  return modules.reduce((sum, m) => sum + edgeFormationPriceHt(m.level), 0);
}

export function formatEdgeDays(days: number): string {
  if (days === 1) return "1 jour";
  if (Number.isInteger(days)) return `${days} jours`;
  return `${String(days).replace(".", ",")} jours`;
}

export function formatEdgeEur(value: number): string {
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}
