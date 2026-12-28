import type {
  BpActivity,
  BpCharge,
  BpComputed,
  BpHypoMap,
  BpHypothesis,
  BpMonthSlice,
  BpVolumes,
} from "@/lib/business-plan/types";

export function roundEuro(value: number) {
  return Math.round(value);
}

export function formatEuro(value: number) {
  const formatted = new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(Math.round(Math.abs(value)));
  if (value < 0) return `−${formatted}`;
  return formatted;
}

export function formatK(value: number) {
  const k = Math.round(value / 1000);
  if (k === 0) return "0 k";
  return `${k > 0 ? "+" : "−"}${Math.abs(k)} k`;
}

export function chargeDedupeKey(charge: Pick<BpCharge, "label" | "month" | "periodicity">) {
  return `${charge.label.trim().toLowerCase()}|${charge.periodicity}|${charge.month ?? ""}`;
}

export function dedupeCharges(charges: BpCharge[]) {
  const map = new Map<string, BpCharge>();
  for (const charge of charges) {
    const key = chargeDedupeKey(charge);
    if (!map.has(key)) map.set(key, charge);
  }
  return [...map.values()];
}

export function formatPct(value: number) {
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(value)} %`;
}

export function monthKey(date: Date | string) {
  const iso = typeof date === "string" ? date.slice(0, 10) : date.toISOString().slice(0, 10);
  return iso.slice(0, 7);
}

export function addMonthKey(ym: string, delta: number) {
  const [year, month] = ym.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function fiscalMonths(startDate: string, endDate: string) {
  const months: string[] = [];
  let cursor = monthKey(startDate);
  const last = monthKey(endDate);
  for (let i = 0; i < 18; i += 1) {
    months.push(cursor);
    if (cursor === last) break;
    cursor = addMonthKey(cursor, 1);
  }
  return months;
}

export function hypothesesToMap(rows: BpHypothesis[]): BpHypoMap {
  const num = (key: string, fallback: number) => {
    const row = rows.find((item) => item.key === key);
    return row ? Number(row.value) : fallback;
  };
  return {
    businessFormationPrice: num("business_formation_price", 4000),
    businessTrainerSharePct: num("business_trainer_share_pct", 30),
    schoolOpcoAmount: num("school_opco_amount", 8300),
    schoolInvoiceStartPct: num("school_invoice_start_pct", 40),
    schoolInvoiceM7Pct: num("school_invoice_m7_pct", 30),
    schoolInvoiceM10Pct: num("school_invoice_m10_pct", 30),
    schoolAdmittedTarget: num("school_admitted_target", 50),
    schoolTrainerCostPct: num("school_trainer_cost_pct", 30),
    licencesArpu: num("licences_arpu", 250),
    careFormationPrice: num("care_formation_price", 1470),
    carePraticienPrice: num("care_praticien_price", 4900),
    careSubscriptionPrice: num("care_subscription_price", 220),
    vatExemptTraining: num("vat_exempt_training", 1) === 1,
    vatLicencesPct: num("vat_licences_pct", 20),
    openingCash: num("tresorerie_ouverture", 7000),
    opcoPaymentDelayDays: num("opco_payment_delay_days", 90),
  };
}

export function delayMonthsFromDays(days: number) {
  if (!Number.isFinite(days) || days <= 0) return 0;
  return Math.max(0, Math.round(days / 30));
}

export function shiftAmountsByMonths(amounts: number[], delayMonths: number) {
  const out = amounts.map(() => 0);
  amounts.forEach((amount, index) => {
    const target = index + delayMonths;
    if (target >= 0 && target < out.length) out[target] += amount;
  });
  return out;
}

export function schoolInvoicedByMonth(
  months: string[],
  contractsStarted: number[],
  opco: number,
  startPct: number,
  m7Pct: number,
  m10Pct: number,
) {
  const billed = months.map(() => 0);
  const indexOf = new Map(months.map((month, index) => [month, index]));
  contractsStarted.forEach((count, startIndex) => {
    if (!count) return;
    const startMonth = months[startIndex];
    if (!startMonth) return;
    const amount = count * opco;
    const apply = (offset: number, pct: number) => {
      const target = addMonthKey(startMonth, offset);
      const index = indexOf.get(target);
      if (index === undefined) return;
      billed[index] += amount * (pct / 100);
    };
    apply(0, startPct);
    apply(6, m7Pct);
    apply(9, m10Pct);
  });
  return billed.map(roundEuro);
}

export function learnersInTraining(months: string[], contractsStarted: number[]) {
  return months.map((month) => {
    let count = 0;
    contractsStarted.forEach((started, startIndex) => {
      const start = months[startIndex];
      if (!start || !started) return;
      const endExclusive = addMonthKey(start, 12);
      if (month >= start && month < endExclusive) count += started;
    });
    return count;
  });
}

export function fixedChargeForMonth(charge: BpCharge, month: string, monthCount: number) {
  if (charge.category !== "fixe") return 0;
  if (charge.periodicity === "mensuelle") return charge.amount;
  if (charge.periodicity === "annuelle") return charge.amount / Math.max(monthCount, 1);
  if (charge.periodicity === "ponctuelle") return charge.month === month ? charge.amount : 0;
  return 0;
}

export function breakEven(fixed: number, variable: number, ca: number) {
  if (ca <= 0) return null;
  const ratio = variable / ca;
  if (ratio >= 1) return null;
  return roundEuro(fixed / (1 - ratio));
}

export function computeExercise(input: {
  startDate: string;
  endDate: string;
  hypotheses: BpHypothesis[];
  volumes: BpVolumes;
  charges: BpCharge[];
}): BpComputed {
  const months = fiscalMonths(input.startDate, input.endDate);
  const hypo = hypothesesToMap(input.hypotheses);
  const vol = input.volumes;
  const charges = dedupeCharges(input.charges);
  const schoolInvoiced = schoolInvoicedByMonth(
    months,
    vol.schoolContractsStarted,
    hypo.schoolOpcoAmount,
    hypo.schoolInvoiceStartPct,
    hypo.schoolInvoiceM7Pct,
    hypo.schoolInvoiceM10Pct,
  );
  const schoolCollected = shiftAmountsByMonths(
    schoolInvoiced,
    delayMonthsFromDays(hypo.opcoPaymentDelayDays),
  );
  const inTraining = learnersInTraining(months, vol.schoolContractsStarted);

  const slices: BpMonthSlice[] = [];
  let cumul = 0;
  let cashCumul = 0;
  const caByActivity: Record<BpActivity, number> = { business: 0, school: 0, licences: 0, care: 0 };
  let variableTotal = 0;
  let fixedTotal = 0;
  let invoicedTotal = 0;
  let collectedTotal = 0;

  months.forEach((month, index) => {
    const businessCa = (vol.businessFormations[index] ?? 0) * hypo.businessFormationPrice;
    const licencesCa = (vol.licencesActiveClients[index] ?? 0) * hypo.licencesArpu;
    const careCa =
      (vol.careFormations[index] ?? 0) * hypo.careFormationPrice +
      (vol.carePraticienParcours[index] ?? 0) * hypo.carePraticienPrice +
      (vol.careSubscribers[index] ?? 0) * hypo.careSubscriptionPrice;
    const schoolConvention = roundEuro((vol.schoolContractsStarted[index] ?? 0) * hypo.schoolOpcoAmount);
    const schoolInvoice = schoolInvoiced[index] ?? 0;
    const schoolCash = schoolCollected[index] ?? 0;
    const business = roundEuro(businessCa);
    const licences = roundEuro(licencesCa);
    const care = roundEuro(careCa);
    const conventionTotal = roundEuro(business + schoolConvention + licences + care);
    const invoicedMonth = roundEuro(business + schoolInvoice + licences + care);
    const collectedMonth = roundEuro(business + schoolCash + licences + care);
    const variableBusiness = roundEuro(businessCa * (hypo.businessTrainerSharePct / 100));
    const variableSchool = roundEuro(
      (inTraining[index] ?? 0) * (hypo.schoolOpcoAmount / 12) * (hypo.schoolTrainerCostPct / 100),
    );
    const variable = roundEuro(variableBusiness + variableSchool);
    const fixed = roundEuro(
      charges.reduce((sum, charge) => sum + fixedChargeForMonth(charge, month, months.length), 0),
    );
    const result = roundEuro(invoicedMonth - variable - fixed);
    cumul = roundEuro(cumul + result);
    cashCumul = roundEuro(cashCumul + collectedMonth - variable - fixed);
    caByActivity.business += business;
    caByActivity.school += schoolConvention;
    caByActivity.licences += licences;
    caByActivity.care += care;
    variableTotal += variable;
    fixedTotal += fixed;
    invoicedTotal += invoicedMonth;
    collectedTotal += collectedMonth;
    slices.push({
      month,
      volumes: {
        businessFormations: vol.businessFormations[index] ?? 0,
        schoolContractsStarted: vol.schoolContractsStarted[index] ?? 0,
        licencesActiveClients: vol.licencesActiveClients[index] ?? 0,
        careFormations: vol.careFormations[index] ?? 0,
        carePraticienParcours: vol.carePraticienParcours[index] ?? 0,
        careSubscribers: vol.careSubscribers[index] ?? 0,
        schoolInTraining: inTraining[index] ?? 0,
      },
      ca: {
        business,
        school: schoolConvention,
        licences,
        care,
        total: conventionTotal,
      },
      invoiced: {
        business,
        school: schoolInvoice,
        licences,
        care,
        total: invoicedMonth,
      },
      collected: {
        business,
        school: schoolCash,
        licences,
        care,
        total: collectedMonth,
      },
      variable: { business: variableBusiness, school: variableSchool, total: variable },
      fixed,
      result,
      resultCumul: cumul,
      cash: roundEuro(hypo.openingCash + cashCumul),
    });
  });

  const caTotal = roundEuro(caByActivity.business + caByActivity.school + caByActivity.licences + caByActivity.care);
  return {
    months,
    slices,
    caByActivity: {
      business: roundEuro(caByActivity.business),
      school: roundEuro(caByActivity.school),
      licences: roundEuro(caByActivity.licences),
      care: roundEuro(caByActivity.care),
    },
    caTotal,
    invoicedTotal: roundEuro(invoicedTotal),
    collectedTotal: roundEuro(collectedTotal),
    opcoPaymentDelayDays: hypo.opcoPaymentDelayDays,
    variableTotal: roundEuro(variableTotal),
    fixedTotal: roundEuro(fixedTotal),
    resultTotal: roundEuro(cumul),
    openingCash: hypo.openingCash,
    cashTotal: roundEuro(hypo.openingCash + cashCumul),
    breakEven: breakEven(fixedTotal, variableTotal, invoicedTotal),
    negativeResultMonths: slices.filter((slice) => slice.result < 0).map((slice) => slice.month),
    negativeCashMonths: slices.filter((slice) => slice.cash < 0).map((slice) => slice.month),
    admissionsTarget: hypo.schoolAdmittedTarget,
  };
}
