import { describe, expect, it } from "vitest";
import { flattenNavItems } from "@/lib/nav/match";
import { buildEntrepriseNav } from "@/lib/nav/nav.entreprise";

describe("buildEntrepriseNav", () => {
  it("laisse Métiers et besoins ouverts pendant l’essai même si le RH payant est fermé", () => {
    const items = flattenNavItems(
      buildEntrepriseNav({
        formationOnly: false,
        saasLocked: true,
        saasModules: { rh: false, learning: false, recruitment: false },
        trialWindowOpen: true,
      }).entries,
    );
    expect(items.find((item) => item.id === "teams")?.lock).toBeFalsy();
    expect(items.find((item) => item.id === "metiers")?.lock).toBeFalsy();
    expect(items.find((item) => item.id === "besoins")?.lock).toBeFalsy();
    expect(items.find((item) => item.id === "analyse")?.lock).toBe(true);
  });

  it("cadenas Métiers après l’essai si le module RH n’est pas ouvert", () => {
    const items = flattenNavItems(
      buildEntrepriseNav({
        formationOnly: false,
        saasLocked: true,
        saasModules: { rh: false, learning: false, recruitment: false },
        trialWindowOpen: false,
      }).entries,
    );
    expect(items.find((item) => item.id === "teams")?.lock).toBeFalsy();
    expect(items.find((item) => item.id === "metiers")?.lock).toBe(true);
    expect(items.find((item) => item.id === "besoins")?.lock).toBe(true);
  });
});
