import { describe, expect, it } from "vitest";
import { firstSentence, stripLineList, stripMarkdownCopy } from "./plain-copy";

describe("plain copy", () => {
  it("retire les astérisques markdown", () => {
    expect(stripMarkdownCopy("**Présentation de la formation : Les bases**\n\nUn texte.")).toBe(
      "Présentation de la formation : Les bases\n\nUn texte.",
    );
  });

  it("extrait une accroche", () => {
    expect(firstSentence("Les équipes apprennent à cadrer un usage de ChatGPT. Le reste suit.")).toBe(
      "Les équipes apprennent à cadrer un usage de ChatGPT.",
    );
  });

  it("nettoie les listes", () => {
    expect(stripLineList("**Objectif 1**\n- Cadrer un usage")).toEqual(["Objectif 1", "Cadrer un usage"]);
  });
});
