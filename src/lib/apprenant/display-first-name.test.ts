import { describe, expect, it } from "vitest";
import { splitPersonName } from "./display-first-name";

describe("splitPersonName", () => {
  it("sépare prénom et nom", () => {
    expect(splitPersonName("Inès SALMON")).toEqual({ firstName: "Inès", lastName: "SALMON" });
    expect(splitPersonName("Ines")).toEqual({ firstName: "Ines", lastName: "" });
    expect(splitPersonName("")).toEqual({ firstName: "", lastName: "" });
  });
});
