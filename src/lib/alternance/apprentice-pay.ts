/** Barème légal du contrat d’apprentissage (pourcentage du SMIC). Estimation indicative. */

import { SMIC_FALLBACK } from "@/lib/alternance/smic";

export const SMIC_BRUT_MENSUEL = SMIC_FALLBACK.monthlyBrut;
export const SMIC_LABEL = "SMIC brut mensuel 35 h";
/** Charges restantes typiques après exonérations apprentissage. */
export const EMPLOYER_CHARGE_RATE = 0.11;
export const NET_RATE = 0.79;
/** Contrats conclus depuis le 8 mars 2026, commencés avant le 1er janvier 2027. */
export const AIDE_BAC2 = 4500;
export const AIDE_BAC3 = 2000;
export const AIDE_EMBAUCHE_ANNUELLE = AIDE_BAC2;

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

export const PREPARED_LEVEL: Record<PreparedTrack, DiplomaLevel> = {
  ntc: "bac2",
  mem: "bac2",
  rem: "bac3",
  rdc: "bac3",
  rpms: "bac2",
};

export const DIPLOMA_SHORT: Record<DiplomaLevel, string> = {
  none: "Sans diplôme",
  cap: "CAP",
  bac: "Bac",
  bac2: "Bac+2",
  bac3: "Bac+3",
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

export function theoreticalHiringAid(track: PreparedTrack): number {
  const level = PREPARED_LEVEL[track];
  if (level === "bac2") return AIDE_BAC2;
  if (level === "bac3") return AIDE_BAC3;
  return 0;
}

/** Même apprenti + même certification = pas de 2e aide. Autre titre (NTC→RDC) = nouvelle aide possible. */
export function hiringAidYearly(input: {
  track: PreparedTrack;
  year: ContractYear;
  companySize: CompanySize;
}): number {
  if (input.year !== 1 || input.companySize === "gte250") return 0;
  return theoreticalHiringAid(input.track);
}

export type PayBreakdown = {
  percent: number;
  youngGrossMonthly: number;
  youngNetMonthly: number;
  companyCostMonthly: number;
  companyCostYearly: number;
  aideMonthly: number;
  aideYearly: number;
  companyNetMonthly: number;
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
  const aideYearly = hiringAidYearly(input);
  const aideMonthly = roundEuro(aideYearly / 12);
  const companyCostYearly = roundEuro(companyCostMonthly * 12);
  const companyNetYearly = roundEuro(companyCostYearly - aideYearly);
  return {
    percent,
    youngGrossMonthly,
    youngNetMonthly,
    companyCostMonthly,
    companyCostYearly,
    aideMonthly,
    aideYearly,
    companyNetMonthly: roundEuro(companyCostMonthly - aideMonthly),
    companyNetYearly,
  };
}

function roundEuro(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatEuro(value: number): string {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(value);
}

export function formatEuroCompact(value: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value);
}
