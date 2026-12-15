import { describe, expect, it } from "vitest";
import { buildPositionnementQuestions, titreFromCursusCode, titreFromSpecialization } from "./positionnement-questions";

describe("positionnement titre", () => {
  it("maps specializations to NTC/MEM/REM", () => {
    expect(titreFromSpecialization("ai_business")).toBe("ntc");
    expect(titreFromSpecialization("retail_experience")).toBe("mem");
    expect(titreFromSpecialization("ai_management")).toBe("rem");
  });

  it("maps cursus code to titre", () => {
    expect(titreFromCursusCode("NTC")).toBe("ntc");
    expect(titreFromCursusCode("MEM-RETAIL")).toBe("mem");
  });

  it("builds scale questions from the referential", () => {
    const qs = buildPositionnementQuestions("ntc");
    expect(qs.some((q) => q.type === "scale" && q.prompt.includes("Prospection"))).toBe(true);
    expect(qs.filter((q) => q.type === "scale").length).toBeGreaterThan(5);
  });
});
