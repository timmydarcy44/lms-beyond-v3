import { describe, expect, it } from "vitest";
import { buildRephrasePrompt, buildSchemaPrompt } from "@/lib/ai/prompts/text-transformation";
import { rephraseStyleInstruction, styleNeedsLearnerPrompt } from "@/lib/ai/rephrase-styles";

describe("styles de reformulation LMS", () => {
  it("n’ouvre un prompt que pour le sur-mesure", () => {
    expect(styleNeedsLearnerPrompt("custom")).toBe(true);
    expect(styleNeedsLearnerPrompt("child")).toBe(false);
    expect(styleNeedsLearnerPrompt("examples")).toBe(false);
    expect(styleNeedsLearnerPrompt("scientific")).toBe(false);
  });

  it("garde les consignes sur-mesure", () => {
    const prompt = buildRephrasePrompt("Le management d’équipe", "custom", "avec le football");
    expect(prompt).toContain("avec le football");
    expect(prompt).toContain("Le management d’équipe");
  });

  it("explique comme à un enfant de 5 ans", () => {
    expect(rephraseStyleInstruction("child")).toMatch(/enfant de 5 ans/);
  });

  it("interdit d’inventer des chiffres en mode scientifique", () => {
    expect(rephraseStyleInstruction("scientific")).toMatch(/chiffre/);
  });

  it("applique la même voix au schéma", () => {
    const prompt = buildSchemaPrompt("Un cycle de vente", "cycle", "child");
    expect(prompt).toContain("enfant de 5 ans");
    expect(prompt).toContain("cycle");
  });
});
