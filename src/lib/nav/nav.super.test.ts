import { describe, expect, it } from "vitest";
import { flattenNavItems } from "@/lib/nav/match";
import { buildSuperNav } from "@/lib/nav/nav.super";

describe("buildSuperNav", () => {
  it("keeps handicap out of the tree when the viewer cannot access it", () => {
    const hidden = flattenNavItems(buildSuperNav({ showHandicap: false, showCare: true }).entries);
    expect(hidden.some((item) => item.id === "handicap" || item.href.startsWith("/handicap"))).toBe(false);
  });

  it("renders handicap once for referent / super admin", () => {
    const shown = flattenNavItems(buildSuperNav({ showHandicap: true, showCare: true }).entries);
    expect(shown.filter((item) => item.id === "handicap")).toHaveLength(1);
  });

  it("hides Care items when the viewer has no Care access", () => {
    const hidden = flattenNavItems(buildSuperNav({ showHandicap: true, showCare: false }).entries);
    expect(hidden.some((item) => item.href.startsWith("/super/care"))).toBe(false);
  });
});
