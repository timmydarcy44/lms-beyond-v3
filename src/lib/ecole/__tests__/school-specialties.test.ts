import { describe, expect, it } from "vitest";
import {
  SCHOOL_SPECIALTIES,
  SCHOOL_SPECIALTY_OPEN_BADGE,
  SCHOOL_TITLE_FULL,
  SCHOOL_UNIVERSES,
  publishedSchoolTestimonials,
  schoolHeroSpecialties,
  schoolUniverseTiles,
  unassignedSchoolSpecialties,
} from "../school-specialties";

describe("SCHOOL_SPECIALTIES", () => {
  it("expose 16 spécialités distinctes sans Bachelor", () => {
    expect(SCHOOL_SPECIALTIES).toHaveLength(16);
    expect(new Set(SCHOOL_SPECIALTIES.map((item) => item.id)).size).toBe(16);
    for (const item of SCHOOL_SPECIALTIES) {
      expect(`${item.badge} ${item.name} ${item.description}`.toLowerCase()).not.toContain("bachelor");
    }
  });

  it("sépare REM (management) et RDC (développement commercial)", () => {
    const rem = SCHOOL_SPECIALTIES.filter((item) => item.titleCode === "REM");
    const rdc = SCHOOL_SPECIALTIES.filter((item) => item.titleCode === "RDC");
    expect(rem).toHaveLength(3);
    expect(rdc).toHaveLength(4);
    expect(SCHOOL_TITLE_FULL.REM).not.toBe(SCHOOL_TITLE_FULL.RDC);
    for (const item of rem) {
      expect(item.description.toLowerCase()).toContain("niveau 6");
      expect(item.description.toLowerCase()).not.toContain("responsable de développement commercial");
    }
    for (const item of rdc) {
      expect(item.description.toLowerCase()).toContain("responsable de développement commercial");
    }
  });

  it("n’affiche aucune vidéo sans droit à l’image", () => {
    for (const item of schoolHeroSpecialties()) {
      if (!item.droitImageOk) {
        expect(item.videoUrl).toBeNull();
      }
    }
  });

  it("associe un Open Badge de spécialisation à chaque cursus publié", () => {
    const pendingBadge = new Set(["pilotage-medico-social", "secretariat-medico-social"]);
    for (const item of SCHOOL_SPECIALTIES) {
      const url = SCHOOL_SPECIALTY_OPEN_BADGE[item.id];
      if (pendingBadge.has(item.id)) {
        expect(url).toBeUndefined();
        continue;
      }
      expect(url).toMatch(/^https:\/\//);
    }
  });

  it("expose une couleur unique par spécialité", () => {
    for (const item of SCHOOL_SPECIALTIES) {
      expect(item.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(item.gradient).toContain(item.color);
    }
  });

  it("décrit les univers sans « un même titre » quand les titres se mélangent", () => {
    const mixed = new Set(["vente", "sport", "ia", "management"]);
    for (const universe of SCHOOL_UNIVERSES) {
      if (mixed.has(universe.id)) {
        expect(universe.description.toLowerCase()).not.toContain("un même titre");
      }
    }
  });

  it("rattache chaque spécialité à un seul univers", () => {
    const tiles = schoolUniverseTiles();
    expect(tiles).toHaveLength(6);
    expect(SCHOOL_UNIVERSES).toHaveLength(6);
    for (const item of SCHOOL_SPECIALTIES) {
      expect(item.univers).toHaveLength(1);
    }
    const ids = tiles.flatMap((tile) => tile.specialties.map((item) => item.id));
    expect(ids).toHaveLength(16);
    expect(new Set(ids).size).toBe(16);
    expect(unassignedSchoolSpecialties()).toEqual([]);
  });

  it("ne publie aucun témoignage sans accord", () => {
    expect(publishedSchoolTestimonials()).toEqual([]);
  });
});
