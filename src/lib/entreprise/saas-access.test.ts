import { describe, expect, it } from "vitest";
import { isSaasLockedAllowedPath, orgHasSaasAccess } from "@/lib/entreprise/saas-access";

describe("orgHasSaasAccess", () => {
  it("verrouille une inscription self-serve récente, même si saas_access est encore true", () => {
    expect(
      orgHasSaasAccess({
        saas_access: true,
        created_at: "2026-12-13T14:00:00.000Z",
      }),
    ).toBe(false);
  });

  it("ouvre les organisations existantes (avant le 13/12/2026)", () => {
    expect(orgHasSaasAccess({ created_at: "2026-11-01T00:00:00.000Z" })).toBe(true);
    expect(orgHasSaasAccess({})).toBe(true);
  });

  it("ouvre si une offre EDGE est déjà posée", () => {
    expect(
      orgHasSaasAccess({
        saas_access: false,
        edge_offer: "learning",
        created_at: "2026-12-13T14:00:00.000Z",
      }),
    ).toBe(true);
  });
});

describe("isSaasLockedAllowedPath", () => {
  it("laisse le canal Avec Byound et le compte", () => {
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/formations/demander")).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/formations/demander-surmesure")).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/formations/suivi")).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/compte")).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/abonnement")).toBe(true);
  });

  it("bloque RH, LMS interne et recrutement", () => {
    expect(isSaasLockedAllowedPath("/dashboard/entreprise")).toBe(false);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/salaries")).toBe(false);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/formations/creer")).toBe(false);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/offres")).toBe(false);
  });
});
