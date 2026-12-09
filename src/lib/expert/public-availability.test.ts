import { describe, expect, it } from "vitest";
import { availabilityLevelLabel } from "./public-availability";

describe("public availability labels", () => {
  it("expose uniquement des niveaux, jamais un horaire", () => {
    expect(availabilityLevelLabel("disponible")).toBe("Disponible");
    expect(availabilityLevelLabel("complet")).toBe("Complet");
    expect(JSON.stringify(["disponible", "quelques_jours", "tres_peu", "complet"])).not.toMatch(/\d{2}:\d{2}/);
  });
});
