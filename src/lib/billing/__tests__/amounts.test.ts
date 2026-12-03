import { describe, expect, it } from "vitest";
import { amountsFromHt, parseHtEurosToCents, tvaCentsForMode } from "@/lib/billing/amounts";

describe("parseHtEurosToCents", () => {
  it("accepte 5 000 et 5000,50", () => {
    expect(parseHtEurosToCents("5 000")).toBe(500_000);
    expect(parseHtEurosToCents("5000,50")).toBe(500_050);
    expect(parseHtEurosToCents("2\u202f490 €")).toBe(249_000);
  });

  it("refuse 0 et le vide", () => {
    expect(parseHtEurosToCents("0")).toBeNull();
    expect(parseHtEurosToCents("")).toBeNull();
  });
});

describe("tvaCentsForMode", () => {
  it("applique 20 % ou 0 selon le mode choisi", () => {
    expect(tvaCentsForMode(500_000, "standard_20")).toBe(100_000);
    expect(tvaCentsForMode(500_000, "formation_261_4_4")).toBe(0);
    expect(tvaCentsForMode(500_000, "zero")).toBe(0);
  });
});

describe("amountsFromHt", () => {
  it("ajoute 20 % au HT catalogue 1 225 €", () => {
    expect(amountsFromHt(122_500, "standard_20")).toEqual({
      htCents: 122_500,
      tvaCents: 24_500,
      ttcCents: 147_000,
    });
  });
});
