import { describe, expect, it } from "vitest";
import { isSaasLockedAllowedPath, orgHasSaasAccess } from "@/lib/entreprise/saas-access";

describe("orgHasSaasAccess", () => {
  it("verrouille une inscription self-serve", () => {
    expect(orgHasSaasAccess({ saas_access: false })).toBe(false);
  });

  it("ouvre les organisations existantes (défaut)", () => {
    expect(orgHasSaasAccess({})).toBe(true);
    expect(orgHasSaasAccess({ saas_access: true })).toBe(true);
  });

  it("ouvre si une offre EDGE est déjà posée", () => {
    expect(orgHasSaasAccess({ saas_access: false, edge_offer: "learning" })).toBe(true);
  });
});

describe("isSaasLockedAllowedPath", () => {
  it("laisse le catalogue organisme et le compte", () => {
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/formations/demander")).toBe(true);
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
