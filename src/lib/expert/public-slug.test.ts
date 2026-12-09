import { describe, expect, it } from "vitest";
import { nextExpertSlug, slugifyExpertName } from "./public-slug";

describe("public expert slug", () => {
  it("slugifie prénom-nom sans e-mail", () => {
    expect(slugifyExpertName("Timmy", "Darcy")).toBe("timmy-darcy");
    expect(slugifyExpertName("Élodie", "Léger")).toBe("elodie-leger");
    expect(slugifyExpertName("a@b.fr", "")).not.toContain("@");
  });

  it("suffixe en cas de collision", () => {
    expect(nextExpertSlug("timmy-darcy", new Set(["timmy-darcy"]))).toBe("timmy-darcy-2");
  });
});
