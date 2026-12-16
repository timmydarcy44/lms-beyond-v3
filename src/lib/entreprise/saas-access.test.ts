import { describe, expect, it } from "vitest";
import {
  isSaasLockedAllowedPath,
  navHrefWithSaasLock,
  orgHasSaasAccess,
  resolveSaasModules,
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

  it("ouvre un module posé depuis Super, même sans paiement plateforme", () => {
    expect(
      orgHasSaasAccess({
        saas_access: false,
        created_at: "2026-12-13T14:00:00.000Z",
        features: [{ feature_key: "beyond_rh", is_enabled: true }],
      }),
    ).toBe(true);
    expect(
      resolveSaasModules({
        saas_access: false,
        created_at: "2026-12-13T14:00:00.000Z",
        features: [{ feature_key: "beyond_rh", is_enabled: true }],
      }),
    ).toEqual({ rh: true, learning: false, recruitment: false });
  });

  it("garde l’essai recrutement tant qu’aucun module n’est posé depuis Super", () => {
    expect(
      resolveSaasModules({
        saas_access: false,
        created_at: "2026-12-13T14:00:00.000Z",
      }),
    ).toEqual({ rh: false, learning: false, recruitment: true });
  });

  it("ferme LMS et Recrutement si Super a coupé un produit, même sur un compte existant", () => {
    const input = {
      created_at: "2026-11-01T00:00:00.000Z",
      features: [{ feature_key: "beyond_rh", is_enabled: false }],
    };
    expect(resolveSaasModules(input)).toEqual({ rh: false, learning: false, recruitment: false });
    expect(orgHasSaasAccess(input)).toBe(false);
  });

  it("ferme un module explicitement coupé depuis Super, y compris un compte existant", () => {
    expect(
      resolveSaasModules({
        created_at: "2026-11-01T00:00:00.000Z",
        features: [
          { feature_key: "beyond_rh", is_enabled: false },
          { feature_key: "beyond_lms", is_enabled: true },
          { feature_key: "beyond_connect", is_enabled: false },
        ],
      }),
    ).toEqual({ rh: false, learning: true, recruitment: false });
    expect(
      orgHasSaasAccess({
        created_at: "2026-11-01T00:00:00.000Z",
        features: [
          { feature_key: "beyond_rh", is_enabled: false },
          { feature_key: "beyond_lms", is_enabled: false },
          { feature_key: "beyond_connect", is_enabled: false },
        ],
      }),
    ).toBe(false);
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

  it("ouvre seulement les modules accordés depuis Super", () => {
    const modules = { rh: true, learning: false, recruitment: false };
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/metiers", modules)).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/formations/creer", modules)).toBe(false);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/offres", modules)).toBe(false);
  });
});
