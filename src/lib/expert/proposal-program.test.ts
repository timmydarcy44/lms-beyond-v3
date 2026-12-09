import { describe, expect, it } from "vitest";
import { createId } from "@/lib/training-courses/cms-types";
import {
  catalogDurationFromDays,
  clampProposalDayRate,
  clampProposalDays,
  emptyProposalProgram,
  EXPERT_MAX_DAY_RATE_EUR,
  EXPERT_MIN_DAY_RATE_EUR,
  EXPERT_RECOMMENDED_DAYS,
  indicativeDaysFromProgram,
  priceFromDays,
  programIsFilled,
} from "./proposal-program";
import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";

describe("proposal days and price", () => {
  it("préconise 2 jours et calcule 2 000 € HT par jour par défaut", () => {
    expect(clampProposalDays(undefined)).toBe(EXPERT_RECOMMENDED_DAYS);
    expect(clampProposalDays(2)).toBe(2);
    expect(clampProposalDays(9)).toBe(5);
    expect(clampProposalDays(0)).toBe(1);
    expect(priceFromDays(2)).toBe(4000);
  });

  it("borne le tarif journalier entre 1 500 et 2 500 € HT", () => {
    expect(clampProposalDayRate(1400)).toBe(EXPERT_MIN_DAY_RATE_EUR);
    expect(clampProposalDayRate(2600)).toBe(EXPERT_MAX_DAY_RATE_EUR);
    expect(priceFromDays(2, 1800)).toBe(3600);
    expect(catalogDurationFromDays(2)).toBe("2 jours");
    expect(catalogDurationFromDays(1)).toBe("1 jour");
  });

  it("ne dérive plus le tarif du volume de programme", () => {
    expect(indicativeDaysFromProgram(emptyProposalProgram())).toBe(1);
    expect(programIsFilled(emptyProposalProgram())).toBe(true);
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
  });
});
