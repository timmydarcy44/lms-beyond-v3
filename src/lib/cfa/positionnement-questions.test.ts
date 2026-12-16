import { describe, expect, it } from "vitest";
import {
  buildPositionnementQuestions,
  isLegacyScalePositionnement,
  MAX_POSITIONNEMENT_QUESTIONS,
  MIN_POSITIONNEMENT_QUESTIONS,
  scaleQuestionCount,
  titreFromCursus,
  titreFromCursusCode,
  titreFromSpecialization,
} from "./positionnement-questions";

describe("positionnement titre", () => {
  it("maps specializations to NTC/MEM/REM", () => {
    expect(titreFromSpecialization("ai_business")).toBe("ntc");
    expect(titreFromSpecialization("retail_experience")).toBe("mem");
    expect(titreFromSpecialization("ai_management")).toBe("rem");
  });

  it("maps cursus code and name to titre", () => {
    expect(titreFromCursusCode("NTC")).toBe("ntc");
    expect(titreFromCursusCode("MEM-RETAIL")).toBe("mem");
    expect(titreFromCursus("RPMS", "Pilotage médico-social")).toBe("rpms");
    expect(titreFromCursus("", "RPMS médico-social")).toBe("rpms");
  });

  it("builds 10 to 15 QCM covering culture, secteur and métier", () => {
    const qs = buildPositionnementQuestions("ntc");
    const asked = qs.filter((q) => q.type === "single");
    expect(asked.length).toBeGreaterThanOrEqual(MIN_POSITIONNEMENT_QUESTIONS);
    expect(asked.length).toBeLessThanOrEqual(MAX_POSITIONNEMENT_QUESTIONS);
    expect(asked.every((q) => (q.options?.length ?? 0) >= 3)).toBe(true);
    expect(qs.some((q) => q.sectionLabel === "Culture générale")).toBe(true);
    expect(qs.some((q) => q.sectionLabel === "Le secteur")).toBe(true);
    expect(qs.some((q) => q.sectionLabel === "Le métier")).toBe(true);
  });

  it("keeps RPMS at 10–15 questions and can add a cursus module", () => {
    const qs = buildPositionnementQuestions("rpms", ["Droit des usagers"]);
    expect(qs.some((q) => String(q.prompt).includes("Droit des usagers"))).toBe(true);
    expect(scaleQuestionCount(qs)).toBeGreaterThanOrEqual(MIN_POSITIONNEMENT_QUESTIONS);
    expect(scaleQuestionCount(qs)).toBeLessThanOrEqual(MAX_POSITIONNEMENT_QUESTIONS);
  });

  it("detects the old scale-only bank", () => {
    expect(
      isLegacyScalePositionnement([
        { id: "q1", type: "scale", prompt: "Parcours usager", min: 1, max: 5 },
        { id: "q2", type: "scale", prompt: "Budget de service", min: 1, max: 5 },
      ]),
    ).toBe(true);
    expect(
      isLegacyScalePositionnement([{ id: "q1", type: "single", prompt: "Un ESSMS ?", options: ["A", "B"] }]),
    ).toBe(false);
  });
});
