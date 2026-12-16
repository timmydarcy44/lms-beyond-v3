import { describe, expect, it } from "vitest";
import { parseDemoCallbackBody } from "@/lib/edge-site/demo-request";

const base = {
  companyName: "Edge Lab",
  contactName: "Timmy Test",
  email: "timmy+test@byound.fr",
  phone: "0612345678",
};

describe("parseDemoCallbackBody", () => {
  it("accepte une demande minimale", () => {
    const parsed = parseDemoCallbackBody(base);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.data.companySize).toBeNull();
    expect(parsed.data.interests).toEqual([]);
  });

  it("valide effectif et intérêts", () => {
    const parsed = parseDemoCallbackBody({
      ...base,
      companySize: "11-49",
      interests: ["former-equipes", "creer-formations"],
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.data.companySize).toBe("11-49");
    expect(parsed.data.interests).toEqual(["former-equipes", "creer-formations"]);
  });

  it("refuse un effectif hors liste", () => {
    const parsed = parseDemoCallbackBody({ ...base, companySize: "1000+" });
    expect(parsed.ok).toBe(false);
  });

  it("refuse un intérêt hors liste", () => {
    const parsed = parseDemoCallbackBody({ ...base, interests: ["autre"] });
    expect(parsed.ok).toBe(false);
  });
});
