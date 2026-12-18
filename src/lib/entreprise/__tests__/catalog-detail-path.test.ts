import { describe, expect, it } from "vitest";
import { entrepriseCatalogDetailPath } from "@/lib/entreprise/catalog-detail-path";
import { matchBusinessCatalogCourse } from "@/lib/entreprise/match-business-catalog-cover";

describe("entrepriseCatalogDetailPath", () => {
  it("pointe vers la fiche dashboard", () => {
    expect(entrepriseCatalogDetailPath("account-management-fidelisation")).toBe(
      "/dashboard/entreprise/formations/demander/account-management-fidelisation",
    );
  });
});

describe("matchBusinessCatalogCourse", () => {
  it("matche le slug du catalogue", () => {
    const course = matchBusinessCatalogCourse(
      { id: "account-management-fidelisation", title: "Account management et fidélisation" },
      [{ slug: "account-management-fidelisation", title: "Account management" }],
    );
    expect(course?.slug).toBe("account-management-fidelisation");
  });
});
