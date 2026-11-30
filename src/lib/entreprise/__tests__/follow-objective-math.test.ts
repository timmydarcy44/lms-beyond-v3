import { describe, expect, it } from "vitest";
import {
  expectedProgressPct,
  formatFrNumber,
  needsUpdate,
  objectiveProgressPct,
} from "@/lib/entreprise/follow-objective-math";

describe("objectiveProgressPct", () => {
  it("calcule un objectif à la hausse", () => {
    expect(objectiveProgressPct(0, 362_000, 480_000)).toBe(75);
  });

  it("calcule un objectif à la baisse (remise 11 % → 8 %)", () => {
    expect(objectiveProgressPct(11, 10, 8)).toBe(33);
  });

  it("retourne null sans cible", () => {
    expect(objectiveProgressPct(0, 10, null)).toBeNull();
  });
});

describe("expectedProgressPct", () => {
  it("fait le prorata entre décision et échéance", () => {
    expect(expectedProgressPct("2026-01-01", "2026-12-31", new Date("2026-07-02T12:00:00"))).toBe(50);
  });
});

describe("needsUpdate", () => {
  it("demande un point si la période est passée sans mise à jour", () => {
    expect(
      needsUpdate({
        lastUpdateAt: "2026-10-12",
        checkpointMonths: 1,
        decidedAt: "2026-01-15",
        now: new Date("2026-11-10"),
      }),
    ).toBe(true);
  });
});

describe("formatFrNumber", () => {
  it("formate une monnaie fr-FR", () => {
    expect(formatFrNumber(362000, "currency_eur")).toMatch(/362/);
    expect(formatFrNumber(362000, "currency_eur")).toMatch(/€/);
  });
});
