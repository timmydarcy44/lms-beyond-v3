import { describe, expect, it } from "vitest";
import { hashProgramStructure, programChangedSinceSend } from "@/lib/training-courses/program-hash";
import { qualiopiCriteria } from "@/lib/training-courses/qualiopi-completeness";
import { resolvePipelineStep, statusChip } from "@/lib/training-courses/proposal-pipeline";
import { sectionColor } from "@/lib/training-courses/section-colors";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";

const course = (overrides: Partial<SurMesureCourse> = {}): SurMesureCourse => ({
  id: "c1",
  title: "Diagnostics",
  short_description: "Desc",
  long_description: null,
  duration: "5 jours",
  level: "Intermédiaire",
  domain: "Immo",
  prerequisites: null,
  specific_needs: null,
  objectives: ["A"],
  audience: ["B"],
  skills: [],
  formats: [],
  intra_price: 5000,
  inter_price: null,
  program_structure: [],
  updated_at: null,
  created_at: null,
  ...overrides,
});

describe("hashProgramStructure", () => {
  it("change si un titre de chapitre change", () => {
    const a = [{ id: "s", title: "S", chapters: [{ id: "c", title: "C", subchapters: [] }] }];
    const b = [{ id: "s", title: "S", chapters: [{ id: "c", title: "Autre", subchapters: [] }] }];
    expect(hashProgramStructure(a)).not.toBe(hashProgramStructure(b));
    expect(programChangedSinceSend(b, hashProgramStructure(a))).toBe(true);
    expect(programChangedSinceSend(a, hashProgramStructure(a))).toBe(false);
  });
});

describe("qualiopiCriteria", () => {
  it("compte 7 critères sans inventer de données", () => {
    const list = qualiopiCriteria(course(), []);
    expect(list).toHaveLength(7);
    expect(list.filter((c) => c.done).map((c) => c.id)).toEqual(["objectives", "audience"]);
  });
});

describe("pipeline", () => {
  it("reste à Acceptée tant qu’il n’y a pas de devis lié", () => {
    expect(resolvePipelineStep(course({ proposal_status: "accepted" }), [])).toBe("accepted");
    expect(statusChip(course({ proposal_status: "accepted" }), "Printngo").tone).toBe("green");
  });
});

describe("sectionColor", () => {
  it("cycle violet / bleu / teal", () => {
    expect(sectionColor(0)).toBe("#8B7BFF");
    expect(sectionColor(1)).toBe("#5EA2FF");
    expect(sectionColor(2)).toBe("#3FD0B8");
  });
});
