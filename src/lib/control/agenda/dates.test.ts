import { describe, expect, it } from "vitest";
import { monthGridKeys, startOfWeekMonday } from "./dates";

describe("grille mensuelle agenda", () => {
  it("affiche décembre (et le 2 janvier) quand on est le 2 décembre, pas novembre", () => {
    const monday = startOfWeekMonday("2026-12-02");
    expect(monday).toBe("2026-11-30");
    const fromWeekStart = monthGridKeys(monday);
    expect(fromWeekStart.includes("2027-01-02")).toBe(false);
    const fromToday = monthGridKeys("2026-12-02");
    expect(fromToday[0]).toBe("2026-11-30");
    expect(fromToday.includes("2026-12-02")).toBe(true);
    expect(fromToday.includes("2027-01-02")).toBe(true);
  });
});
