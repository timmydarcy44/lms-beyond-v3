import { describe, expect, it } from "vitest";
import { emptyProposalProgram, indicativeDaysFromProgram, priceFromDays, programIsFilled } from "./proposal-program";
import { addSection, addChapter, addSubchapter } from "@/lib/training-courses/program-mutations";

describe("proposal program duration", () => {
  it("reste à 1 journée pour un programme court", () => {
    expect(indicativeDaysFromProgram(emptyProposalProgram())).toBe(1);
    expect(priceFromDays(1)).toBe(2000);
  });

  it("plafonne à 5 journées", () => {
    let sections = emptyProposalProgram();
    for (let i = 0; i < 12; i += 1) sections = addSection(sections);
    const first = sections[0]?.id;
    if (first) {
      for (let i = 0; i < 8; i += 1) {
        sections = addChapter(sections, first);
        const chapter = sections[0]?.chapters.at(-1);
        if (chapter) {
          sections = addSubchapter(sections, first, chapter.id);
          sections = addSubchapter(sections, first, chapter.id);
        }
      }
    }
    expect(indicativeDaysFromProgram(sections)).toBe(5);
    expect(programIsFilled(emptyProposalProgram())).toBe(true);
  });
});
