import { describe, expect, it } from "vitest";
import { computeExercise, formatEuro, hypothesesToMap } from "./compute";
import { SEED_CHARGES, SEED_EXERCICE_END, SEED_EXERCICE_START, SEED_HYPOTHESES, SEED_VOLUMES } from "./seed";

describe("business plan seed 2027-2028", () => {
  const plan = computeExercise({
    startDate: SEED_EXERCICE_START,
    endDate: SEED_EXERCICE_END,
    hypotheses: SEED_HYPOTHESES,
    volumes: SEED_VOLUMES,
    charges: SEED_CHARGES,
  });

  it("met 0 € de CA de septembre à décembre", () => {
    expect(plan.slices.slice(0, 4).map((slice) => slice.ca.total)).toEqual([0, 0, 0, 0]);
    expect(plan.slices[0]?.result).toBe(-9833);
    expect(plan.openingCash).toBe(7000);
    expect(plan.slices[0]?.cash).toBe(7000 - 9833);
  });

  it("n’a pas de CA école avant la rentrée septembre 2028", () => {
    expect(SEED_VOLUMES.schoolContractsStarted.every((n) => n === 0)).toBe(true);
    expect(plan.slices.every((slice) => slice.ca.school === 0)).toBe(true);
    expect(plan.caByActivity.school).toBe(0);
  });

  it("formate le CA en français", () => {
    expect(formatEuro(plan.caTotal)).toMatch(/€/);
  });

  it("facture l’OPCO 40 / 30 / 30", () => {
    const hypo = hypothesesToMap(SEED_HYPOTHESES);
    expect(hypo.schoolInvoiceStartPct + hypo.schoolInvoiceM7Pct + hypo.schoolInvoiceM10Pct).toBe(100);
  });

  it("ne compte les charges fixes qu’une fois", () => {
    expect(plan.slices[0]?.fixed).toBe(9833);
    expect(plan.slices[7]?.fixed).toBe(9833 + 1500);
    const doubled = computeExercise({
      startDate: SEED_EXERCICE_START,
      endDate: SEED_EXERCICE_END,
      hypotheses: SEED_HYPOTHESES,
      volumes: SEED_VOLUMES,
      charges: [...SEED_CHARGES, ...SEED_CHARGES],
    });
    expect(doubled.slices[0]?.fixed).toBe(9833);
    expect(doubled.slices[0]?.result).toBe(plan.slices[0]?.result);
  });
});
