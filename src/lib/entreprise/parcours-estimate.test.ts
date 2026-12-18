import { describe, expect, it } from "vitest";
import {
  computeEstimate,
  formatEurHt,
  parseDurationHours,
  parseModuleLevel,
  resolveModulePricing,
  roundCentime,
  type EstimateModule,
} from "@/lib/entreprise/parcours-estimate";

const mod = (partial: Partial<EstimateModule> & Pick<EstimateModule, "id">): EstimateModule => ({
  title: "Module",
  level: 1,
  durationLabel: "3 h",
  hours: 3,
  price: 100,
  unit: "participant",
  ...partial,
});

describe("parseModuleLevel", () => {
  it("reads 1 / 2 / 3 and common labels, never invents", () => {
    expect(parseModuleLevel("Niveau 1")).toBe(1);
    expect(parseModuleLevel("Intermédiaire")).toBe(2);
    expect(parseModuleLevel("Expert")).toBe(3);
    expect(parseModuleLevel("")).toBe(null);
    expect(parseModuleLevel("Confirmé")).toBe(null);
  });
});

describe("parseDurationHours", () => {
  it("parses hours and minutes only", () => {
    expect(parseDurationHours("3 h")).toBe(3);
    expect(parseDurationHours("1h30")).toBe(1.5);
    expect(parseDurationHours("90 min")).toBe(1.5);
    expect(parseDurationHours("2 jours")).toBe(null);
  });
});

describe("resolveModulePricing", () => {
  it("prefers inter as per participant", () => {
    expect(resolveModulePricing({ inter_price: 400, intra_price: 2400 })).toEqual({
      price: 400,
      unit: "participant",
    });
  });

  it("uses intra as group when no inter", () => {
    expect(resolveModulePricing({ intra_price: 2400 })).toEqual({ price: 2400, unit: "groupe" });
  });

  it("returns quote when flagged and no amount", () => {
    expect(resolveModulePricing({ price_on_quote: true })).toEqual({ price: null, unit: null });
  });
});

describe("computeEstimate", () => {
  it("multiplies per-participant prices", () => {
    const result = computeEstimate({
      participantCount: 2,
      modules: [mod({ id: "a", price: 400, unit: "participant" })],
    });
    expect(result.totalHt).toBe(800);
    expect(result.perParticipant).toBe(400);
    expect(result.lines[0]?.lineTotal).toBe(800);
  });

  it("does not multiply group or package prices", () => {
    const result = computeEstimate({
      participantCount: 4,
      modules: [
        mod({ id: "g", price: 2000, unit: "groupe" }),
        mod({ id: "f", price: 1500, unit: "forfait" }),
      ],
    });
    expect(result.totalHt).toBe(3500);
    expect(result.perParticipant).toBe(875);
    expect(result.lines[0]?.lineTotal).toBe(2000);
    expect(result.lines[0]?.perParticipant).toBe(500);
  });

  it("keeps quote items out of the total", () => {
    const result = computeEstimate({
      participantCount: 2,
      modules: [
        mod({ id: "a", price: 100, unit: "participant" }),
        mod({ id: "q", price: null, unit: null }),
      ],
    });
    expect(result.totalHt).toBe(200);
    expect(result.hasQuoteItems).toBe(true);
    expect(result.allQuote).toBe(false);
    expect(result.lines[1]?.lineTotal).toBe(null);
  });

  it("uses Sur devis when every line is a quote", () => {
    const result = computeEstimate({
      participantCount: 3,
      modules: [mod({ id: "q", price: null, unit: null })],
    });
    expect(result.totalHt).toBe(null);
    expect(result.allQuote).toBe(true);
  });

  it("rounds to the centime and formats fr-FR", () => {
    expect(roundCentime(10.005)).toBe(10.01);
    expect(formatEurHt(1234.5)).toMatch(/1[\s\u00a0]234,50/);
  });

  it("shows an empty parcours as no total", () => {
    const result = computeEstimate({ participantCount: 2, modules: [] });
    expect(result.totalHt).toBe(null);
    expect(result.moduleCount).toBe(0);
  });
});
