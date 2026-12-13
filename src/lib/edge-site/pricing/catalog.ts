import type { Commitment, RecruitmentPlan } from "@/lib/edge-site/pricing/types";

/** Prix de référence (engagement 12 mois, paiement mensuel). */
export const FLEXIBLE_UPLIFT_BPS = 20;
/** Remise si paiement de l’année en une fois (déjà utilisée sur la grille EDGE). */
export const ANNUAL_PAYMENT_DISCOUNT_BPS = 20;
export const LIST_LEARNING_UNIT_CENTS = 800;

export type RhBand = {
  min: number;
  max: number;
  monthlyCents: number | null;
  label: string;
};

export const RH_BANDS: readonly RhBand[] = [
  { min: 1, max: 10, monthlyCents: 6_900, label: "1–10 collaborateurs" },
  { min: 11, max: 20, monthlyCents: 12_900, label: "11–20 collaborateurs" },
  { min: 21, max: 50, monthlyCents: 24_900, label: "21–50 collaborateurs" },
  { min: 51, max: 100, monthlyCents: 44_900, label: "51–100 collaborateurs" },
  { min: 101, max: 250, monthlyCents: 99_000, label: "101–250 collaborateurs" },
  { min: 251, max: 500, monthlyCents: 169_000, label: "251–500 collaborateurs" },
  { min: 501, max: 1_000, monthlyCents: 299_000, label: "501–1 000 collaborateurs" },
  { min: 1_001, max: Number.POSITIVE_INFINITY, monthlyCents: null, label: "plus de 1 000 collaborateurs" },
];

export type LearningBand = {
  min: number;
  max: number;
  unitCents: number | null;
  label: string;
};

export const LEARNING_BANDS: readonly LearningBand[] = [
  { min: 1, max: 99, unitCents: 800, label: "1–99 apprenants" },
  { min: 100, max: 249, unitCents: 750, label: "100–249 apprenants" },
  { min: 250, max: 499, unitCents: 700, label: "250–499 apprenants" },
  { min: 500, max: 999, unitCents: 650, label: "500–999 apprenants" },
  { min: 1_000, max: 2_499, unitCents: 600, label: "1 000–2 499 apprenants" },
  { min: 2_500, max: Number.POSITIVE_INFINITY, unitCents: null, label: "2 500 apprenants et plus" },
];

export type RecruitmentOffer = {
  id: RecruitmentPlan;
  label: string;
  monthlyCents: number;
  simultaneousOffers: number;
  evaluationsPerMonth: number;
};

export const RECRUITMENT_PLANS: readonly RecruitmentOffer[] = [
  { id: "essential", label: "Essential", monthlyCents: 14_900, simultaneousOffers: 3, evaluationsPerMonth: 20 },
  { id: "pro", label: "Pro", monthlyCents: 29_900, simultaneousOffers: 10, evaluationsPerMonth: 60 },
  { id: "enterprise", label: "Enterprise", monthlyCents: 59_900, simultaneousOffers: 30, evaluationsPerMonth: 150 },
];

export function rhBandFor(employees: number): RhBand {
  const n = Math.max(1, Math.floor(employees));
  return RH_BANDS.find((band) => n >= band.min && n <= band.max) ?? RH_BANDS[RH_BANDS.length - 1];
}

export function learningBandFor(learners: number): LearningBand {
  const n = Math.max(1, Math.floor(learners));
  return LEARNING_BANDS.find((band) => n >= band.min && n <= band.max) ?? LEARNING_BANDS[LEARNING_BANDS.length - 1];
}

export function recruitmentPlan(id: RecruitmentPlan): RecruitmentOffer {
  return RECRUITMENT_PLANS.find((plan) => plan.id === id) ?? RECRUITMENT_PLANS[1];
}

export function applyCommitment(cents: number, commitment: Commitment): number {
  if (commitment === "flexible") {
    return Math.round((cents * (100 + FLEXIBLE_UPLIFT_BPS)) / 100);
  }
  if (commitment === "prepaid") {
    return Math.round((cents * (100 - ANNUAL_PAYMENT_DISCOUNT_BPS)) / 100);
  }
  return cents;
}
