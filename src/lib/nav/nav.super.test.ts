import { describe, expect, it } from "vitest";
import { flattenNavItems } from "@/lib/nav/match";
import { buildSuperNav } from "@/lib/nav/nav.super";

describe("buildSuperNav", () => {
  it("keeps handicap out of the tree when the viewer cannot access it", () => {
    const hidden = flattenNavItems(buildSuperNav({ showHandicap: false, showCare: true }).entries);
    expect(hidden.some((item) => item.id === "handicap" || item.href.startsWith("/handicap"))).toBe(false);
  });

  it("renders handicap once for referent / super admin", () => {
    const shown = flattenNavItems(buildSuperNav({ showHandicap: true, showCare: true }).entries);
    expect(shown.filter((item) => item.id === "handicap")).toHaveLength(1);
  });

  it("hides Care items when the viewer has no Care access", () => {
    const hidden = flattenNavItems(buildSuperNav({ showHandicap: true, showCare: false }).entries);
    expect(hidden.some((item) => item.href.startsWith("/super/care"))).toBe(false);
  });

  it("ajoute Praticiens dans Care", () => {
    const items = flattenNavItems(buildSuperNav({ showHandicap: false, showCare: true }).entries);
    expect(items.find((item) => item.id === "care-praticiens")).toMatchObject({
      href: "/super/care/praticiens",
      label: "Praticiens",
    });
  });

  it("ajoute Créer un module dans le thème Formation, sans retirer la création LMS", () => {
    const items = flattenNavItems(buildSuperNav({ showHandicap: false, showCare: false }).entries);
    expect(items.find((item) => item.id === "creer-module")).toMatchObject({
      href: "/super/modules",
      label: "Créer un module",
      accent: "create",
    });
    expect(items.find((item) => item.id === "lms")?.href).toBe("/super/lms/formations");
  });

  it("sépare Prospect entreprise et Entreprises d'accueil dans le thème École", () => {
    const items = flattenNavItems(buildSuperNav({ showHandicap: false, showCare: false }).entries);
    expect(items.find((item) => item.id === "prospect-entreprise")).toMatchObject({
      href: "/super/crm/cfa/entreprises",
      label: "Prospect entreprise",
    });
    expect(items.find((item) => item.id === "accueil")).toMatchObject({
      href: "/super/crm/cfa/entreprises-accueil",
      label: "Entreprises d'accueil",
    });
  });

  it("ouvre Open Badges sur la liste des badge classes", () => {
    const items = flattenNavItems(buildSuperNav({ showHandicap: false, showCare: false }).entries);
    expect(items.find((item) => item.id === "badges")?.href).toBe("/super/open-badges/badgeclasses");
  });

  it("place Comptes clients hors du thème Business, après Accueil et Agenda", () => {
    const nav = buildSuperNav({ showHandicap: false, showCare: false });
    const top = nav.entries.filter((entry) => entry.type === "link").map((entry) => entry.id);
    expect(top.slice(0, 3)).toEqual(["home", "agenda", "comptes"]);
    const business = nav.entries
      .filter((entry) => entry.type === "group")
      .flatMap((entry) => entry.children)
      .find((child) => child.type === "theme" && child.theme.id === "business");
    expect(business && business.type === "theme" ? business.theme.items.map((item) => item.id) : []).not.toContain(
      "comptes",
    );
  });
});
