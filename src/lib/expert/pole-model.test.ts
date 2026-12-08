import { describe, expect, it } from "vitest";
import { hasActiveCare, membershipsForCareFlag } from "./pole-model";

describe("membershipsForCareFlag", () => {
  it("masque Care si /super n’a pas coché le pôle", () => {
    const next = membershipsForCareFlag(
      [
        { pole: "formation", status: "active" },
        { pole: "care", status: "active" },
      ],
      false,
    );
    expect(hasActiveCare(next)).toBe(false);
    expect(next.map((item) => item.pole)).toEqual(["formation"]);
  });

  it("active Care uniquement si le flag super est vrai", () => {
    const next = membershipsForCareFlag([{ pole: "formation", status: "active" }], true);
    expect(hasActiveCare(next)).toBe(true);
  });
});
