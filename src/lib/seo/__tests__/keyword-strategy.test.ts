import { describe, expect, it } from "vitest";
import { effectiveFocusKeyword, listSeoKeywordTargets, resolveSeoKeywordStrategy } from "../keyword-strategy";

describe("resolveSeoKeywordStrategy", () => {
  it("mappe le hub Business vers l’OF national", () => {
    const strategy = resolveSeoKeywordStrategy("/business");
    expect(strategy.cluster).toBe("of_national");
    expect(strategy.primary).toMatch(/organisme de formation IA et management/i);
  });

  it("préfère la fiche cursus au hub /ecole", () => {
    const strategy = resolveSeoKeywordStrategy("/ecole/ntc/ai-business");
    expect(strategy.cluster).toBe("cursus");
    expect(strategy.primary).toMatch(/commercial IA Caen/i);
  });

  it("garde Caen et Le Havre sur le hub école", () => {
    const hub = resolveSeoKeywordStrategy("/ecole");
    expect(hub.primary).toMatch(/Caen/i);
    expect(hub.primary).toMatch(/Havre/i);
    expect(hub.secondary.join(" ")).toMatch(/Le Havre/i);
  });

  it("ajoute Le Havre en secondaire sur une fiche cursus", () => {
    expect(resolveSeoKeywordStrategy("/ecole/ntc/ai-business").secondary.join(" ")).toMatch(/Havre/i);
  });

  it("cible aussi CFA Le Havre dans le tableau mots-clés", () => {
    expect(listSeoKeywordTargets().some((item) => item.keyword === "CFA Le Havre")).toBe(true);
  });

  it("cible BTS NDRC et MCO Caen / Le Havre sur les pages alternative", () => {
    const strategy = resolveSeoKeywordStrategy("/alternative-bts-alternance");
    expect(strategy.primary).toMatch(/BTS NDRC Caen/i);
    expect(strategy.secondary.join(" ")).toMatch(/BTS MCO/i);
    expect(resolveSeoKeywordStrategy("/alternative-bts-ndrc").secondary.join(" ")).toMatch(/NTC/i);
    const targets = listSeoKeywordTargets().map((item) => item.keyword);
    expect(targets).toEqual(
      expect.arrayContaining([
        "BTS NDRC Caen",
        "BTS NDRC Le Havre",
        "BTS MCO Caen",
        "BTS MCO Le Havre",
        "BTS GPME Caen",
        "titre pro NTC",
      ]),
    );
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
