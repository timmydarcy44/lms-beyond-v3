import { describe, expect, it } from "vitest";
import { buildRephrasePrompt, buildSchemaPrompt } from "@/lib/ai/prompts/text-transformation";
import { rephraseStyleInstruction, styleNeedsLearnerPrompt } from "@/lib/ai/rephrase-styles";

describe("styles de reformulation LMS", () => {
  it("demande un prompt pour la thématique et le sur-mesure", () => {
    expect(styleNeedsLearnerPrompt("theme")).toBe(true);
    expect(styleNeedsLearnerPrompt("custom")).toBe(true);
    expect(styleNeedsLearnerPrompt("child")).toBe(false);
    expect(styleNeedsLearnerPrompt("examples")).toBe(false);
  });

  it("ancre la thématique dans le prompt texte", () => {
    const prompt = buildRephrasePrompt("Le management d’équipe", "theme", "le football");
    expect(prompt).toContain("le football");
    expect(prompt).toContain("Le management d’équipe");
  });

  it("explique comme à un enfant de 5 ans", () => {
    expect(rephraseStyleInstruction("child")).toMatch(/enfant de 5 ans/);
  });

  it("applique la même voix au schéma", () => {
    const prompt = buildSchemaPrompt("Un cycle de vente", "cycle", "theme", "l’art");
    expect(prompt).toContain("l’art");
    expect(prompt).toContain("cycle");
  });
});
