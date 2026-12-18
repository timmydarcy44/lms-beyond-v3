import { describe, expect, it } from "vitest";
import { moduleThemeColor } from "@/lib/entreprise/module-theme-color";

describe("moduleThemeColor", () => {
  it("is stable for a given thematic name", () => {
    expect(moduleThemeColor("Négociation")).toBe(moduleThemeColor("Négociation"));
  });

  it("does not invent a label, only a swatch", () => {
    expect(moduleThemeColor("Management")).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });
});
