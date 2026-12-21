import { describe, expect, it } from "vitest";
import { layoutPdfItemsToText } from "./extract-interview-file";

describe("layoutPdfItemsToText", () => {
  it("sépare les colonnes d'une grille sur une même ligne", () => {
    const text = layoutPdfItemsToText([
      { str: "Autonomie", x: 40, y: 500 },
      { str: "2/5", x: 280, y: 500 },
      { str: "À renforcer", x: 360, y: 500 },
      { str: "Relation client", x: 40, y: 470 },
      { str: "4/5", x: 280, y: 470 },
    ]);
    expect(text).toContain("Autonomie | 2/5 | À renforcer");
    expect(text).toContain("Relation client | 4/5");
  });
});
