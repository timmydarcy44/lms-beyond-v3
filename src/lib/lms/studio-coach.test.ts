import { describe, expect, it } from "vitest";
import {
  arrangeCoachQuiz,
  looksLikeQuizRequest,
  quizMixCounts,
  studioCoachGreeting,
  type CoachQuizQuestion,
} from "./studio-coach";

function closed(i: number): CoachQuizQuestion {
  return {
    type: "closed",
    question: `Question fermée numéro ${i} sur le chapitre`,
    options: ["A1", "A2", "A3"],
    correctIndex: 1,
    explanation: "Parce que le cours le dit clairement.",
    sourceRef: "Chapitre 1 · Intro",
  };
}

function open(i: number): CoachQuizQuestion {
  return {
    type: "open",
    question: `Question ouverte numéro ${i} sur le chapitre`,
    expectedPoints: ["Point un", "Point deux"],
    modelAnswer: "Une réponse modèle complète du cours.",
    sourceRef: "Chapitre 1 · Intro",
  };
}

describe("studio coach quiz", () => {
  it("salue sans dire qu’une section est terminée", () => {
    expect(studioCoachGreeting("Timmy")).toContain("Salut Timmy 👋");
    expect(studioCoachGreeting("Timmy")).toMatch(/même en cours de lecture/);
    expect(studioCoachGreeting("Timmy")).not.toMatch(/termin/i);
  });

  it("détecte une demande de quiz en texte libre", () => {
    expect(looksLikeQuizRequest("Teste-moi sur ce chapitre.")).toBe(true);
    expect(looksLikeQuizRequest("C’est quoi la neuroéducation ?")).toBe(false);
  });

  it("mélange 60/40, commence fermée, jamais deux ouvertes d’affilée", () => {
    expect(quizMixCounts(5)).toEqual({ total: 5, open: 2, closed: 3 });
    const mixed = arrangeCoachQuiz(
      [closed(1), closed(2), closed(3), closed(4), open(1), open(2), open(3)],
      5,
    );
    expect(mixed).toHaveLength(5);
    expect(mixed[0]?.type).toBe("closed");
    expect(mixed.filter((row) => row.type === "open")).toHaveLength(2);
    for (let i = 1; i < mixed.length; i += 1) {
      expect(mixed[i]?.type === "open" && mixed[i - 1]?.type === "open").toBe(false);
    }
  });
});
