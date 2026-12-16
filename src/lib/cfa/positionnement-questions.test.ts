import { describe, expect, it } from "vitest";
import { examToQuestions, scorePositionnement } from "./positionnement-exam";
import { RPMS_EXAM } from "./positionnement-exams/rpms";
import { NTC_EXAM } from "./positionnement-exams/ntc";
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
  });
});

describe("examens RNCP", () => {
  it("installe le QCM RPMS à 40 questions et 4 parties", () => {
    expect(RPMS_EXAM.titre).toContain("RNCP38575");
    expect(RPMS_EXAM.parties).toHaveLength(4);
    expect(RPMS_EXAM.parties.every((part) => part.questions.length === 10)).toBe(true);
    const qs = examToQuestions(RPMS_EXAM);
    expect(scaleQuestionCount(qs)).toBe(40);
    const q01 = qs.find((row) => row.id === "Q01");
    expect(q01?.correct).toBe("Moins de 10 salariés");
  });

  it("aligne NTC sur le même barème", () => {
    expect(NTC_EXAM.parties).toHaveLength(4);
    expect(scaleQuestionCount(examToQuestions(NTC_EXAM))).toBe(MAX_POSITIONNEMENT_QUESTIONS);
  });

  it("buildPositionnementQuestions produit 40 QCM pour chaque titre", () => {
    for (const titre of ["ntc", "mem", "rem", "rdc", "rpms", "sama"] as const) {
      const qs = buildPositionnementQuestions(titre);
      expect(scaleQuestionCount(qs)).toBe(MIN_POSITIONNEMENT_QUESTIONS);
      expect(qs.filter((q) => q.type === "single").every((q) => Boolean(q.correct))).toBe(true);
    }
  });

  it("note 1 point par bonne réponse et les seuils par partie", () => {
    const qs = examToQuestions(RPMS_EXAM);
    const answers: Record<string, unknown> = {};
    for (const question of qs.filter((row) => row.type === "single")) {
      answers[question.id] = question.correct;
    }
    const scored = scorePositionnement(qs, answers);
    expect(scored.total).toBe(40);
    expect(scored.parts).toHaveLength(4);
    expect(scored.parts.every((part) => part.niveau === "acquis")).toBe(true);
  });

  it("détecte l’ancien gabarit", () => {
    expect(
      isLegacyScalePositionnement([{ id: "q1", type: "scale", prompt: "Parcours usager", min: 1, max: 5 }]),
    ).toBe(true);
    expect(isLegacyScalePositionnement(buildPositionnementQuestions("rpms"))).toBe(false);
  });
});
