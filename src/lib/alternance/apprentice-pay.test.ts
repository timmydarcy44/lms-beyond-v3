import { describe, expect, it } from "vitest";
import { computeApprenticePay, smicPercent } from "./apprentice-pay";

describe("apprentice pay grid", () => {
  it("under 18 year 1 → 27% SMIC", () => {
    expect(smicPercent({ ageBand: "u18", year: 1, lastDiploma: "none", track: "ntc" })).toBe(27);
  });

  it("21–25 year 1 → 53%", () => {
    expect(smicPercent({ ageBand: "a21_25", year: 1, lastDiploma: "bac", track: "ntc" })).toBe(53);
  });

  it("26+ → 100%", () => {
    expect(smicPercent({ ageBand: "a26", year: 1, lastDiploma: "none", track: "ntc" })).toBe(100);
  });

  it("same-level diploma adds 15 points", () => {
    expect(smicPercent({ ageBand: "a18_20", year: 1, lastDiploma: "bac2", track: "ntc" })).toBe(58);
  });

  it("company cost includes charges; first-year aid if <250", () => {
    const pay = computeApprenticePay({
      ageBand: "a21_25",
      year: 1,
      lastDiploma: "bac",
      track: "ntc",
      companySize: "lt250",
    });
    expect(pay.percent).toBe(53);
    expect(pay.youngGrossMonthly).toBeGreaterThan(900);
    expect(pay.companyCostMonthly).toBeGreaterThan(pay.youngGrossMonthly);
    expect(pay.aideYearly).toBe(4500);
    expect(pay.companyNetMonthly).toBeCloseTo(pay.companyCostMonthly - pay.aideMonthly, 2);
    expect(pay.companyNetYearly).toBeLessThan(pay.companyCostYearly);
  });

  it("Bac+3 first-year aid is 2 000 € under 250 employees", () => {
    const pay = computeApprenticePay({
      ageBand: "a21_25",
      year: 1,
      lastDiploma: "bac",
      track: "rdc",
      companySize: "lt11",
    });
    expect(pay.aideYearly).toBe(2000);
  });

  it("no hiring aid from the 2nd year or at 250+ employees", () => {
    expect(
      computeApprenticePay({
        ageBand: "a21_25",
        year: 2,
        lastDiploma: "bac",
        track: "ntc",
        companySize: "lt250",
      }).aideYearly,
    ).toBe(0);
    expect(
      computeApprenticePay({
        ageBand: "a21_25",
        year: 1,
        lastDiploma: "bac",
        track: "ntc",
        companySize: "gte250",
      }).aideYearly,
    ).toBe(0);
  });
});
