import { describe, expect, it } from "vitest";
import { isExpertLockedRoute } from "./expert-access";

describe("isExpertLockedRoute", () => {
  it("laisse Mes missions accessible avant validation du profil", () => {
    expect(isExpertLockedRoute("/dashboard/expert/interventions")).toBe(false);
    expect(isExpertLockedRoute("/dashboard/expert/interventions/fd-1")).toBe(false);
  });

  it("bloque agenda et revenus tant que le profil n’est pas validé", () => {
    expect(isExpertLockedRoute("/dashboard/expert/agenda")).toBe(true);
    expect(isExpertLockedRoute("/dashboard/expert/revenus")).toBe(true);
  });
});
