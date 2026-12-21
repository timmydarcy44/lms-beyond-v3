import { describe, expect, it } from "vitest";
import { classifyFormationFunding, computePdcLedger, eurosToCents } from "./pdc";

describe("classifyFormationFunding", () => {
  it("traite le financement entreprise / PDC comme une déduction d’enveloppe", () => {
    expect(classifyFormationFunding("direct")).toBe("pdc");
    expect(classifyFormationFunding(null)).toBe("pdc");
  });

  it("isole les financements OPCO", () => {
    expect(classifyFormationFunding("opco")).toBe("opco");
    expect(classifyFormationFunding("subrogation")).toBe("opco");
  });
});

describe("computePdcLedger", () => {
  it("déduit les formations PDC et totalise l’OPCO à part", () => {
    expect(
      computePdcLedger({
        budgetCents: 100_000_00,
        lines: [
          { amountCents: 12_000_00, funding: "pdc" },
          { amountCents: 8_000_00, funding: "opco" },
          { amountCents: 3_000_00, funding: "pdc" },
        ],
      }),
    ).toEqual({
      budgetCents: 100_000_00,
      pdcSpentCents: 15_000_00,
      remainingCents: 85_000_00,
      opcoCents: 8_000_00,
    });
  });
});

describe("eurosToCents", () => {
  it("accepte une saisie française", () => {
    expect(eurosToCents("12 500,50")).toBe(1_250_050);
  });
});
