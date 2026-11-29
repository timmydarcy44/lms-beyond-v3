import { describe, expect, it } from "vitest";
import { effectiveFocusKeyword, resolveSeoKeywordStrategy } from "../keyword-strategy";

describe("resolveSeoKeywordStrategy", () => {
  it("mappe le hub Business vers l’OF national", () => {
    const strategy = resolveSeoKeywordStrategy("/business");
    expect(strategy.cluster).toBe("of_national");
    expect(strategy.primary).toMatch(/organisme de formation commerciale/i);
    expect(strategy.avoid.join(" ")).toMatch(/BTS MCO/i);
  });

  it("préfère la fiche cursus au hub /ecole", () => {
    const strategy = resolveSeoKeywordStrategy("/ecole/ntc/ai-business");
    expect(strategy.cluster).toBe("cursus");
    expect(strategy.primary).toMatch(/commercial IA Caen/i);
  });

  it("garde Caen sur le hub école", () => {
    expect(resolveSeoKeywordStrategy("/ecole").primary).toMatch(/Caen/i);
  });

  it("respecte un mot-clé déjà saisi", () => {
    expect(effectiveFocusKeyword("/business", "formation commerciale IA")).toBe(
      "formation commerciale IA",
    );
    expect(effectiveFocusKeyword("/business", "  ")).toBe(
      resolveSeoKeywordStrategy("/business").primary,
    );
  });
});
