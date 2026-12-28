export const BP_ACTIVITIES = ["business", "school", "licences", "care"] as const;
export type BpActivity = (typeof BP_ACTIVITIES)[number];

export const BP_ACTIVITY_LABELS: Record<BpActivity, string> = {
  business: "Byound Business",
  school: "Byound School",
  licences: "Licences Beyond",
  care: "Byound Care",
};

export const BP_ACTIVITY_COLORS: Record<BpActivity, string> = {
  business: "#8B7BFF",
  school: "#FF9B54",
  licences: "#5EA2FF",
  care: "#3FD0B8",
};

export type BpChargeCategory = "fixe" | "variable";
export type BpChargePeriodicity = "mensuelle" | "annuelle" | "ponctuelle";
export type BpChargeStatus = "valide" | "estimation";
export type BpExerciceStatus = "brouillon" | "actif" | "clos";

export type BpHypothesis = {
  id?: string;
  key: string;
  label: string;
  value: number;
  unit: string;
  comment: string;
};

export type BpMonthlyObjective = {
  id?: string;
  month: string;
  activity: BpActivity | "school";
  indicator: string;
  value: number;
};

export type BpCharge = {
  id?: string;
  label: string;
  category: BpChargeCategory;
  amount: number;
  periodicity: BpChargePeriodicity;
  month: string | null;
  status: BpChargeStatus;
  comment: string;
};

export type BpHypoMap = {
  businessFormationPrice: number;
  businessTrainerSharePct: number;
  schoolOpcoAmount: number;
  schoolInvoiceStartPct: number;
  schoolInvoiceM7Pct: number;
  schoolInvoiceM10Pct: number;
  schoolAdmittedTarget: number;
  schoolTrainerCostPct: number;
  licencesArpu: number;
  careFormationPrice: number;
  carePraticienPrice: number;
  careSubscriptionPrice: number;
  vatExemptTraining: boolean;
  vatLicencesPct: number;
  openingCash: number;
  opcoPaymentDelayDays: number;
};

export type BpVolumes = {
  businessFormations: number[];
  schoolContractsStarted: number[];
  licencesActiveClients: number[];
  careFormations: number[];
  carePraticienParcours: number[];
  careSubscribers: number[];
};

export const VOLUME_INDICATORS = {
  businessFormations: { activity: "business" as const, indicator: "formations" },
  schoolContractsStarted: { activity: "school" as const, indicator: "contrats_demarres" },
  licencesActiveClients: { activity: "licences" as const, indicator: "clients_actifs" },
  careFormations: { activity: "care" as const, indicator: "formations" },
  carePraticienParcours: { activity: "care" as const, indicator: "parcours_praticiens" },
  careSubscribers: { activity: "care" as const, indicator: "praticiens_abonnes" },
  schoolAdmissions: { activity: "school" as const, indicator: "admissions" },
};

export type BpMonthSlice = {
  month: string;
  volumes: {
    businessFormations: number;
    schoolContractsStarted: number;
    licencesActiveClients: number;
    careFormations: number;
    carePraticienParcours: number;
    careSubscribers: number;
    schoolInTraining: number;
  };
  ca: Record<BpActivity, number> & { total: number };
  invoiced: Record<BpActivity, number> & { total: number };
  collected: Record<BpActivity, number> & { total: number };
  variable: { business: number; school: number; total: number };
  fixed: number;
  result: number;
  resultCumul: number;
  cash: number;
};

export type BpComputed = {
  months: string[];
  slices: BpMonthSlice[];
  caByActivity: Record<BpActivity, number>;
  caTotal: number;
  invoicedTotal: number;
  collectedTotal: number;
  opcoPaymentDelayDays: number;
  variableTotal: number;
  fixedTotal: number;
  resultTotal: number;
  openingCash: number;
  cashTotal: number;
  breakEven: number | null;
  negativeResultMonths: string[];
  negativeCashMonths: string[];
  admissionsTarget: number;
};
