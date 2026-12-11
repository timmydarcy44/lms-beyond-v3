import { describe, expect, it } from "vitest";
import { businessCatalogCoverMap, matchBusinessCatalogCover } from "@/lib/entreprise/match-business-catalog-cover";

describe("covers catalogue entreprise", () => {
  it("associe une formation à sa cover par slug", () => {
    const cover = matchBusinessCatalogCover(
      { id: "account-management-fidelisation", title: "Account management et fidélisation" },
      [
        {
          slug: "account-management-fidelisation",
          title: "Autre titre",
          cover_url: "https://cdn.example/cover.jpg",
        },
      ],
    );
    expect(cover).toBe("https://cdn.example/cover.jpg");
  });

  it("fournit une photo pour chaque formation du catalogue", () => {
    const map = businessCatalogCoverMap([
      { id: "ia-commerciale-processus", title: "Automatisation et IA Commerciale : Optimisez vos Processus" },
    ]);
    expect(map["ia-commerciale-processus"]).toMatch(/^https:\/\//);
  });
});
