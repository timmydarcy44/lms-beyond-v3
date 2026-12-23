import { describe, expect, it } from "vitest";
import {
  exposeCount,
  formatKAnonHeadcount,
  formatUnderTargetPill,
  hideZeroCount,
  K_ANON,
  teamFilterEnabled,
} from "@/lib/radar-equipe/k-anonymity";
import { mondayOfCurrentWeek } from "@/lib/radar-equipe/week";
import { buildJadeAnalysePage } from "@/lib/radar-equipe/build-analyse";

describe("k-anonymity analyse d’équipe", () => {
  it("fixe k = 5", () => {
    expect(K_ANON).toBe(5);
  });

  it("masque les zéros", () => {
    expect(hideZeroCount(0)).toBe(true);
    expect(formatKAnonHeadcount(0).visible).toBe(false);
    expect(formatUnderTargetPill(0).visible).toBe(false);
    expect(exposeCount(0)).toBeNull();
  });

  it("ne révèle jamais un effectif 1–4", () => {
    for (const n of [1, 2, 3, 4]) {
      const head = formatKAnonHeadcount(n);
      expect(head.visible).toBe(true);
      if (head.visible) {
        expect(head.label).not.toMatch(/\b[1-4]\b/);
        expect(head.label).toMatch(/moins de 5/);
      }
      const pill = formatUnderTargetPill(n);
      expect(pill.visible).toBe(true);
      if (pill.visible) expect(pill.pill).toBe("moins de 5 sous la cible");
      expect(exposeCount(n)).toBeNull();
      expect(teamFilterEnabled(n)).toBe(false);
    }
  });

  it("affiche n dès 5", () => {
    expect(formatKAnonHeadcount(5)).toEqual({ visible: true, label: "5 collaborateurs" });
    expect(formatUnderTargetPill(7)).toEqual({ visible: true, pill: "7 sous la cible" });
    expect(exposeCount(6)).toBe(6);
    expect(teamFilterEnabled(5)).toBe(true);
  });

  it("date = lundi de la semaine, pas le jour courant", () => {
    const wednesday = new Date("2026-12-23T12:00:00+01:00");
    const monday = mondayOfCurrentWeek(wednesday);
    expect(monday.getDay()).toBe(1);
    expect(monday.getDate()).toBe(21);
  });

  it("payload Jade : pas de zéro, RH désactivée, Byound", () => {
    const page = buildJadeAnalysePage("all");
    expect(page.insufficient).toBe(false);
    expect(JSON.stringify(page)).not.toMatch(/marketplace BCT/);
    expect(JSON.stringify(page)).not.toMatch(/\bBeyond\b/);
    expect(page.actions.some((a) => a.linkLabel === "Voir les experts")).toBe(true);
    expect(page.actions.some((a) => a.body.includes("Byound"))).toBe(true);
    expect(page.teams.find((t) => t.name.includes("RH"))?.enabled).toBe(false);
    expect(page.signals.some((s) => /0 signaux|Abandons : 0/i.test(`${s.title} ${s.body}`))).toBe(false);
    const rh = buildJadeAnalysePage("jade-rh");
    expect(rh.insufficient).toBe(true);
  });
});
