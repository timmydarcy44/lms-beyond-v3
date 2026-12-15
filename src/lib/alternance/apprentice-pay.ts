/** Barème légal du contrat d’apprentissage (pourcentage du SMIC). Estimation indicative. */

import { SMIC_FALLBACK } from "@/lib/alternance/smic";

export const SMIC_BRUT_MENSUEL = SMIC_FALLBACK.monthlyBrut;
export const SMIC_LABEL = "SMIC brut mensuel 35 h";
/** Charges restantes typiques après exonérations apprentissage. */
export const EMPLOYER_CHARGE_RATE = 0.11;
export const NET_RATE = 0.79;
export const AIDE_EMBAUCHE_ANNUELLE = 6000;

export type AgeBand = "u18" | "a18_20" | "a21_25" | "a26";
export type ContractYear = 1 | 2 | 3;
export type DiplomaLevel = "none" | "cap" | "bac" | "bac2" | "bac3";
export type PreparedTrack = "ntc" | "mem" | "rem" | "rdc" | "rpms";
export type CompanySize = "lt11" | "lt250" | "gte250";

const GRID: Record<AgeBand, [number, number, number]> = {
  u18: [27, 39, 55],
  a18_20: [43, 51, 67],
  a21_25: [53, 61, 78],
  a26: [100, 100, 100],
};

const PREPARED_LEVEL: Record<PreparedTrack, DiplomaLevel> = {
  ntc: "bac2",
  mem: "bac2",
  rem: "bac3",
  rdc: "bac3",
  rpms: "bac2",
};

const LEVEL_RANK: Record<DiplomaLevel, number> = {
  none: 0,
  cap: 1,
  bac: 2,
  bac2: 3,
  bac3: 4,
};

export function ageBandFromYears(age: number): AgeBand {
  if (age < 18) return "u18";
  if (age < 21) return "a18_20";
  if (age < 26) return "a21_25";
  return "a26";
}

export function smicPercent(input: {
  ageBand: AgeBand;
  year: ContractYear;
  lastDiploma: DiplomaLevel;
  track: PreparedTrack;
}): number {
  const base = GRID[input.ageBand][input.year - 1];
  const sameOrHigher = LEVEL_RANK[input.lastDiploma] >= LEVEL_RANK[PREPARED_LEVEL[input.track]];
  const boosted = sameOrHigher && input.ageBand !== "a26" ? base + 15 : base;
  return Math.min(100, boosted);
}

export type PayBreakdown = {
  percent: number;
  youngGrossMonthly: number;
  youngNetMonthly: number;
  companyCostMonthly: number;
  companyCostYearly: number;
  aideMonthly: number;
  aideYearly: number;
  companyNetYearly: number;
};

export function computeApprenticePay(input: {
  ageBand: AgeBand;
  year: ContractYear;
  lastDiploma: DiplomaLevel;
  track: PreparedTrack;
  companySize: CompanySize;
  smicMonthly?: number;
}): PayBreakdown {
  const percent = smicPercent(input);
  const smic = input.smicMonthly && input.smicMonthly > 0 ? input.smicMonthly : SMIC_BRUT_MENSUEL;
  const youngGrossMonthly = roundEuro((smic * percent) / 100);
  const youngNetMonthly = roundEuro(youngGrossMonthly * NET_RATE);
  const charges = youngGrossMonthly * EMPLOYER_CHARGE_RATE;
  const companyCostMonthly = roundEuro(youngGrossMonthly + charges);
  const aideYearly = input.year === 1 && input.companySize !== "gte250" ? AIDE_EMBAUCHE_ANNUELLE : 0;
  const aideMonthly = roundEuro(aideYearly / 12);
  const companyCostYearly = roundEuro(companyCostMonthly * 12);
  return {
    percent,
    youngGrossMonthly,
    youngNetMonthly,
    companyCostMonthly,
    companyCostYearly,
    aideMonthly,
    aideYearly,
    companyNetYearly: roundEuro(companyCostYearly - aideYearly),
  };
}

function roundEuro(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatEuro(value: number): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(value);
}
