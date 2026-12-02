import { describe, expect, it } from "vitest";
import { buildAgendaReportPrompt, hasAgendaReportSource } from "./polish-report";

describe("polish-report", () => {
  it("refuse un CR vide", () => {
    expect(hasAgendaReportSource("  ", "")).toBe(false);
    expect(hasAgendaReportSource("besoin IA", "")).toBe(true);
  });

  it("garde les notes dans le prompt", () => {
    const prompt = buildAgendaReportPrompt({
      title: "Bertrand LEGEAI",
      whenLabel: "jeu. 10 déc. · 17:00 – 18:30",
      notes: "veut une formation IA",
      draft: "point rapide",
    });
    expect(prompt).toContain("veut une formation IA");
    expect(prompt).toContain("point rapide");
    expect(prompt).toContain("N’invente aucun chiffre");
  });
});
