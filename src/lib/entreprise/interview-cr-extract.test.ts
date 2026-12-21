import { describe, expect, it } from "vitest";
import {
  actionPlanLooksThin,
  htmlTablesToMarkdown,
  mergeActionPlan,
  normalizeInterviewExtract,
} from "./interview-cr-extract";

describe("htmlTablesToMarkdown", () => {
  it("transcrit une grille Word en lignes critère | note", () => {
    const html = `<p>CR</p><table><tr><th>Critère</th><th>Note</th></tr><tr><td>Autonomie</td><td>2/5</td></tr><tr><td>Relation client</td><td>4/5</td></tr></table>`;
    const out = htmlTablesToMarkdown(html);
    expect(out).toContain("[GRILLE]");
    expect(out).toContain("Autonomie | 2/5");
    expect(out).toContain("Relation client | 4/5");
  });
});

describe("normalizeInterviewExtract", () => {
  it("conserve la grille et refuse les scores inventés vides", () => {
    const parsed = normalizeInterviewExtract({
      evaluation_grid: [
        { criterion: "Autonomie", score: "2/5", scale: "1-5", comment: "à accompagner", level: "gap" },
        { title: "  ", score: "5" },
      ],
      grid_insights: { strengths: ["Relation client"], gaps: ["Autonomie 2/5"], summary: "Écart autonomie" },
      missions: [{ title: "Plan d'accompagnement autonomie", description: "Écart grille : Autonomie (2/5)" }],
    });
    expect(parsed.evaluation_grid).toEqual([
      {
        criterion: "Autonomie",
        score: "2/5",
        scale: "1-5",
        comment: "à accompagner",
        level: "gap",
      },
    ]);
    expect(parsed.grid_insights.gaps).toEqual(["Autonomie 2/5"]);
    expect(parsed.missions[0]?.description).toContain("Autonomie");
  });

  it("conserve la synthèse rédigée à partir de la grille", () => {
    const parsed = normalizeInterviewExtract({
      synthesis: "Faits : autonomie 2/5. Accords : un tutorat. Prochaines étapes : point à 30 jours.",
      evaluation_grid: [{ criterion: "Autonomie", score: "2/5", level: "gap" }],
    });
    expect(parsed.synthesis).toContain("autonomie 2/5");
  });

  it("sans grille : tableaux vides", () => {
    expect(normalizeInterviewExtract({ objectives: [] }).evaluation_grid).toEqual([]);
  });

  it("juge trop léger un plan de deux lignes alors que la grille a plusieurs écarts", () => {
    const parsed = normalizeInterviewExtract({
      evaluation_grid: [
        { criterion: "Autonomie", score: "2/5", level: "gap" },
        { criterion: "Organisation", score: "2/5", level: "gap" },
        { criterion: "Reporting", score: "1/5", level: "gap" },
      ],
      missions: [{ title: "S'améliorer", description: "Global" }],
    });
    expect(actionPlanLooksThin(parsed)).toBe(true);
  });

  it("fusionne un second plan sans dupliquer les titres", () => {
    const base = normalizeInterviewExtract({
      missions: [{ title: "Tutorat autonomie", description: "Écart Autonomie 2/5 — séances hebdo." }],
    });
    const merged = mergeActionPlan(base, {
      missions: [
        { title: "Tutorat autonomie", description: "doublon" },
        { title: "Reporting mensuel", description: "Écart Reporting 1/5 — tableau de bord le 5." },
        { title: "Point à 30 jours", description: "Revue des écarts autonomie et organisation avec le manager." },
      ],
      training_needs: [{ title: "Excel", description: "Lier à l'organisation 2/5." }],
      objectives: [{ title: "Délai de reporting", metric: "jours", target: 5, description: "Dossier clos le 5." }],
    });
    expect(merged.missions).toHaveLength(3);
    expect(merged.training_needs[0]?.title).toBe("Excel");
    expect(actionPlanLooksThin(merged)).toBe(false);
  });
});
