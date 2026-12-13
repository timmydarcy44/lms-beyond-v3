import { describe, expect, it } from "vitest";
import {
  isSaasLockedAllowedPath,
  navHrefWithSaasLock,
  orgHasSaasAccess,
  SAAS_SUBSCRIBE_HREF,
} from "@/lib/entreprise/saas-access";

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

  it("laisse l’accueil, les 3 collègues et les offres", () => {
    expect(isSaasLockedAllowedPath("/dashboard/entreprise")).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/salaries")).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/salaries/abc")).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/offres")).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/offres/nouvelle")).toBe(true);
  });

  it("envoie un onglet cadenassé vers le configurateur tarifs", () => {
    expect(navHrefWithSaasLock("/dashboard/entreprise/metiers", true)).toBe(SAAS_SUBSCRIBE_HREF);
    expect(navHrefWithSaasLock("/dashboard/entreprise/offres", false)).toBe("/dashboard/entreprise/offres");
  });

  it("bloque LMS interne et le reste du SaaS", () => {
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/formations/creer")).toBe(false);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/metiers")).toBe(false);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/statistiques")).toBe(false);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/talents")).toBe(false);
  });
});
