import { describe, expect, it } from "vitest";
import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";
import {
  buildSessionPlan,
  parseFormationDuration,
} from "@/lib/training-courses/surmesure-planning";

function section(title: string, chapterTitles: string[]): TrainingProgramSection {
  return {
    id: title,
    title,
    chapters: chapterTitles.map((c) => ({
      id: c,
      title: c,
      subchapters: [{ id: `${c}-1`, title: "Point" }],
    })),
  };
}

describe("parseFormationDuration", () => {
  it("lit 5 jours", () => {
    const d = parseFormationDuration("5 jours");
    expect(d.days).toBe(5);
    expect(d.halfDays).toBe(10);
    expect(d.hours).toBe(35);
  });
});

describe("buildSessionPlan", () => {
  it("étale un programme court sur 5 jours, pas seulement 2", () => {
    const structure = [
      section("S1", ["C1", "C2", "C3"]),
      section("S2", ["C4", "C5", "C6"]),
      section("S3", ["C7", "C8", "C9"]),
      section("S4", ["C10", "C11", "C12"]),
    ];
    const plan = buildSessionPlan(structure, "5 jours");
    const days = [...new Set(plan.map((s) => s.day))];
    expect(plan).toHaveLength(10);
    expect(days).toEqual([1, 2, 3, 4, 5]);
    expect(plan.filter((s) => s.sections.length > 0).length).toBeGreaterThanOrEqual(8);
  });

  it("garde 2 jours quand la durée est 2 jours", () => {
    const structure = [section("S1", ["A", "B"]), section("S2", ["C", "D"])];
    const plan = buildSessionPlan(structure, "2 jours");
    expect([...new Set(plan.map((s) => s.day))]).toEqual([1, 2]);
    expect(plan).toHaveLength(4);
  });
});
