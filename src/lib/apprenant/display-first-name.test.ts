import { describe, expect, it } from "vitest";
import { resolveLearnerDisplayFirstName, splitPersonName } from "./display-first-name";

describe("splitPersonName", () => {
  it("sépare prénom et nom", () => {
    expect(splitPersonName("Inès SALMON")).toEqual({ firstName: "Inès", lastName: "SALMON" });
    expect(splitPersonName("Ines")).toEqual({ firstName: "Ines", lastName: "" });
    expect(splitPersonName("")).toEqual({ firstName: "", lastName: "" });
  });
});

describe("resolveLearnerDisplayFirstName", () => {
  it("prend le prénom du nom complet avant l’heuristique e-mail", () => {
    expect(
      resolveLearnerDisplayFirstName({
        profileFirstName: null,
        profileFullName: "Inès SALMON",
        email: "julinesalmon@gmail.com",
      }),
    ).toBe("Inès");
  });

  it("heuristique e-mail seulement s’il n’y a ni prénom ni nom complet", () => {
    expect(
      resolveLearnerDisplayFirstName({
        email: "julinesalmon@gmail.com",
      }),
    ).toBe("Julin");
  });
});
