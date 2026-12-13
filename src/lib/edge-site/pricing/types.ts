export type Commitment = "annual" | "prepaid" | "flexible";
export type RecruitmentPlan = "essential" | "pro" | "enterprise";
export type PricingModule = "rh" | "learning" | "recruitment";

export type QuoteInput = {
  employees: number;
  rh: boolean;
  learning: { enabled: boolean; learners: number };
  recruitment: { enabled: boolean; plan: RecruitmentPlan };
  commitment: Commitment;
};

export type QuoteLine = {
  module: PricingModule;
  label: string;
  monthlyCents: number | null;
  detail?: string;
};

export type LearningQuoteMeta = {
  requested: number;
  billedLicences: number;
  spareLicences: number;
  unitCents: number;
  volumeDiscountPct: number;
};

export type Quote = {
  lines: QuoteLine[];
  monthlyCents: number;
  yearlyCents: number;
  needsQuote: boolean;
  learning?: LearningQuoteMeta;
};
