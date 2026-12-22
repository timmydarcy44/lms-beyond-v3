import { describe, expect, it } from "vitest";
import {
  actionPlanLooksThin,
  composeGridSynthesis,
  enrichGridFromSource,
  htmlTablesToMarkdown,
  interpretGridMark,
  mergeActionPlan,
  normalizeInterviewExtract,
  parseGridTables,
  stripSynthesisMarkup,
  synthesisClaimsEmptyGrid,
  synthesisMissesGrid,
} from "./interview-cr-extract";

describe("htmlTablesToMarkdown", () => {
  it("transcrit une grille Word en lignes critère | note", () => {
    const html = `<p>CR</p><table><tr><th>Critère</th><th>Note</th></tr><tr><td>Autonomie</td><td>2/5</td></tr><tr><td>Relation client</td><td>4/5</td></tr></table>`;
    const out = htmlTablesToMarkdown(html);
    expect(out).toContain("[GRILLE]");
    expect(out).toContain("Autonomie | 2/5");
    expect(out).toContain("Relation client | 4/5");
  });

  it("garde les cases vides pour aligner une croix sur Maîtrisé, sans la colonne Cible", () => {
    const html = `<table><tr><th>Critère</th><th>Non acquis</th><th>En cours</th><th>Acquis</th><th>Maîtrisé</th><th>Cible</th></tr><tr><td>Autonomie</td><td></td><td></td><td></td><td>X</td><td>●</td></tr><tr><td>Relation client</td><td></td><td>X</td><td></td><td></td><td>●</td></tr></table>`;
    const md = htmlTablesToMarkdown(html);
    expect(md).toContain("Autonomie |  |  |  | X | X");
    const rows = parseGridTables(md);
    expect(rows.find((row) => row.criterion === "Autonomie")?.score).toBe("Maîtrisé");
    expect(rows.find((row) => row.criterion === "Relation client")?.score).toBe("En cours");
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

  it("traduit une case qualitative en Maîtrisé / Non acquis", () => {
    expect(interpretGridMark("X", "colonne Maîtrisé")).toEqual({ score: "Maîtrisé", level: "strength" });
    expect(interpretGridMark(null, "non acquis")).toEqual({ score: "Non acquis", level: "gap" });
    expect(interpretGridMark("cible", null)).toEqual({ score: null, level: null });
    const parsed = normalizeInterviewExtract({
      evaluation_grid: [
        { criterion: "Autonomie", score: "", comment: "en cours", level: null },
        { criterion: "Relation client", score: "acquis" },
      ],
    });
    expect(parsed.evaluation_grid[0]?.score).toBe("En cours");
    expect(parsed.evaluation_grid[1]?.score).toBe("Acquis");
  });

  it("rédige une synthèse à partir de la grille si le texte l’ignore", () => {
    const parsed = normalizeInterviewExtract({
      synthesis: "Entretien correct.",
      evaluation_grid: [
        { criterion: "Autonomie", score: "Non acquis", level: "gap" },
        { criterion: "Relation client", score: "Maîtrisé", level: "strength" },
      ],
    });
    expect(synthesisMissesGrid(parsed)).toBe(true);
    expect(composeGridSynthesis(parsed)).toContain("Autonomie : Non acquis");
    expect(composeGridSynthesis(parsed)).toContain("Relation client : Maîtrisé");
  });

  it("retire le markdown et ne dit pas que la grille est vide", () => {
    expect(stripSynthesisMarkup("**Autonomie** : Maîtrisé")).toBe("Autonomie : Maîtrisé");
    expect(synthesisClaimsEmptyGrid("La grille d'évaluation n'est pas remplie.")).toBe(true);
  });

  it("complète les notes depuis le tableau source en ignorant Cible", () => {
    const source = `Critère | Non acquis | En cours | Acquis | Maîtrisé | Cible
Avoir le sens du service client | | | X | | ●
Faire preuve d'autonomie | | | | X | ●`;
    const parsed = enrichGridFromSource(
      normalizeInterviewExtract({
        synthesis: "La grille n'est pas remplie.",
        evaluation_grid: [
          { criterion: "Avoir le sens du service client", score: null },
          { criterion: "Faire preuve d'autonomie", score: "cible" },
        ],
      }),
      source,
    );
    expect(parsed.evaluation_grid[0]?.score).toBe("Acquis");
    expect(parsed.evaluation_grid[1]?.score).toBe("Maîtrisé");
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
