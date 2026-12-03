import { describe, expect, it } from "vitest";
import {
  BYOUND_COMPANY,
  formatNda,
  mergeOfSettingsIntoCompany,
  ndaActivityDeclaration,
  ndaDigits,
  resolveOfNda,
} from "@/lib/company";

describe("NDA Byound", () => {
  it("fixe le numéro officiel 28140502614", () => {
    expect(BYOUND_COMPANY.nda.replace(/\D/g, "")).toBe("28140502614");
    expect(ndaDigits(null)).toBe("28140502614");
    expect(formatNda(BYOUND_COMPANY.nda)).toBe("28 14 05026 14");
    expect(ndaActivityDeclaration()).toContain("n° 28 14 05026 14");
    expect(ndaActivityDeclaration()).toContain("préfet de région Normandie");
  });

  it("ignore l’ancien placeholder et un of_settings vide", () => {
    expect(resolveOfNda(null)).toBe("28140502614");
    expect(resolveOfNda("28280164028")).toBe("28140502614");
    expect(mergeOfSettingsIntoCompany({ nda: "" }).nda).toBe("28140502614");
  });
});
