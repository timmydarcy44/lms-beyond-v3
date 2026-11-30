import { describe, expect, it } from "vitest";
import {
  clampInterviewPeriodYears,
  computeCareerInterviewDeadlines,
  isCareerInterviewDocument,
} from "../career-interview-deadlines";

describe("computeCareerInterviewDeadlines", () => {
  it("ne calcule rien sans date d’arrivée", () => {
    const result = computeCareerInterviewDeadlines({ hireDate: null, today: "2026-11-30" });
    expect(result.computable).toBe(false);
    expect(result.items).toEqual([]);
  });

  it("fixe le 1er entretien dans l’année qui suit l’embauche", () => {
    const result = computeCareerInterviewDeadlines({
      hireDate: "2026-03-15",
      today: "2026-11-30",
    });
    expect(result.computable).toBe(true);
    const next = result.items.find((item) => item.key === "next_parcours");
    expect(next?.date).toBe("2027-03-15");
    expect(next?.status).toBe("upcoming");
  });

  it("repart du dernier entretien (y compris importé / ancien régime) + 4 ans", () => {
    const result = computeCareerInterviewDeadlines({
      hireDate: "2023-03-15",
      lastProfessionalDate: "2025-03-15",
      today: "2026-11-30",
    });
    expect(result.items.find((item) => item.key === "last_professional")).toMatchObject({
      date: "2025-03-15",
      status: "done",
    });
    expect(result.items.find((item) => item.key === "next_parcours")?.date).toBe("2029-03-15");
    expect(result.items.find((item) => item.key === "state_of_play")?.date).toBe("2031-03-15");
  });

  it("respecte un accord collectif à 3 ans", () => {
    const result = computeCareerInterviewDeadlines({
      hireDate: "2023-03-15",
      lastProfessionalDate: "2025-03-15",
      periodYears: 3,
      today: "2026-11-30",
    });
    expect(result.periodYears).toBe(3);
    expect(result.items.find((item) => item.key === "next_parcours")?.date).toBe("2028-03-15");
  });

  it("signale un entretien en retard si l’échéance est passée", () => {
    const result = computeCareerInterviewDeadlines({
      hireDate: "2022-01-10",
      today: "2026-11-30",
    });
    expect(result.items.find((item) => item.key === "next_parcours")?.status).toBe("late");
  });

  it("n’affiche la mi-carrière que si la visite est saisie (pas de date de naissance)", () => {
    const without = computeCareerInterviewDeadlines({ hireDate: "2010-01-01", today: "2026-11-30" });
    expect(without.items.some((item) => item.key === "midcareer")).toBe(false);
    const withVisit = computeCareerInterviewDeadlines({
      hireDate: "2010-01-01",
      midcareerVisitDate: "2026-10-01",
      today: "2026-11-30",
    });
    expect(withVisit.items.find((item) => item.key === "midcareer")?.date).toBe("2026-12-01");
    expect(withVisit.items.find((item) => item.key === "midcareer")?.status).toBe("to_plan");
  });
});

describe("clampInterviewPeriodYears", () => {
  it("borne entre 1 et 4", () => {
    expect(clampInterviewPeriodYears(undefined)).toBe(4);
    expect(clampInterviewPeriodYears(3)).toBe(3);
    expect(clampInterviewPeriodYears(8)).toBe(4);
    expect(clampInterviewPeriodYears(0)).toBe(1);
  });
});

describe("isCareerInterviewDocument", () => {
  it("reconnaît le type parcours et un titre ancien régime", () => {
    expect(isCareerInterviewDocument({ document_type: "entretien_parcours" })).toBe(true);
    expect(isCareerInterviewDocument({ document_type: "entretien_annuel", title: "Entretien annuel" })).toBe(false);
    expect(
      isCareerInterviewDocument({ document_type: "entretien_individuel", title: "Entretien professionnel" }),
    ).toBe(true);
  });
});
