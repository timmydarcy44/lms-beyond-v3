import { describe, expect, it } from "vitest";
import { createId } from "@/lib/training-courses/cms-types";
import { emptyProposalProgram, indicativeDaysFromProgram, priceFromDays, programIsFilled } from "./proposal-program";
import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";

describe("proposal program duration", () => {
  it("reste à 1 journée pour un programme court", () => {
    expect(indicativeDaysFromProgram(emptyProposalProgram())).toBe(1);
    expect(priceFromDays(1)).toBe(2000);
  });

  it("plafonne à 5 journées", () => {
    const sections: TrainingProgramSection[] = Array.from({ length: 12 }, (_, index) => ({
      id: createId(),
      title: `Section ${index + 1}`,
      chapters: Array.from({ length: 4 }, () => ({
        id: createId(),
        title: "Chapitre",
        subchapters: [
          { id: createId(), title: "A" },
          { id: createId(), title: "B" },
          { id: createId(), title: "C" },
        ],
      })),
    }));
    expect(indicativeDaysFromProgram(sections)).toBe(5);
    expect(programIsFilled(emptyProposalProgram())).toBe(true);
  });
});
