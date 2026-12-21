import { describe, expect, it } from "vitest";
import {
  isSaasComplimentaryGrant,
  isSaasComplimentaryGrantActive,
  isSaasLockedAllowedPath,
  isSaasTrialActive,
  isSaasTrialWindowOpen,
  shouldShowSaasTrialHint,
  navHrefWithSaasLock,
  orgHasSaasAccess,
  resolveSaasModules,
  saasTrialCountdown,
  saasTrialSeatLimitApplies,
  SAAS_SUBSCRIBE_HREF,
} from "@/lib/entreprise/saas-access";

const DURING_TRIAL = Date.parse("2026-12-16T12:00:00.000Z");
const AFTER_TRIAL = Date.parse("2027-02-01T12:00:00.000Z");
const NEW_ORG = {
  saas_access: true as const,
  created_at: "2026-12-13T14:00:00.000Z",
};

describe("orgHasSaasAccess", () => {
  it("ouvre un vrai essai de 30 jours pour une inscription récente", () => {
    expect(orgHasSaasAccess({ ...NEW_ORG, now: DURING_TRIAL })).toBe(true);
    expect(resolveSaasModules({ ...NEW_ORG, now: DURING_TRIAL })).toEqual({
      rh: true,
      learning: true,
      recruitment: true,
    });
    expect(isSaasTrialActive({ ...NEW_ORG, now: DURING_TRIAL })).toBe(true);
    expect(isSaasTrialWindowOpen({ ...NEW_ORG, now: DURING_TRIAL })).toBe(true);
    expect(saasTrialSeatLimitApplies({ ...NEW_ORG, now: DURING_TRIAL })).toBe(true);
  });

  it("verrouille RH, LMS et recrutement à la fin de l’essai", () => {
    expect(orgHasSaasAccess({ ...NEW_ORG, now: AFTER_TRIAL })).toBe(false);
    expect(resolveSaasModules({ ...NEW_ORG, now: AFTER_TRIAL })).toEqual({
      rh: false,
      learning: false,
      recruitment: false,
    });
    expect(isSaasTrialActive({ ...NEW_ORG, now: AFTER_TRIAL })).toBe(false);
  });

  it("respecte trial_ends_at s’il est posé", () => {
    expect(
      orgHasSaasAccess({
        ...NEW_ORG,
        trial_ends_at: "2026-12-20T00:00:00.000Z",
        now: Date.parse("2026-12-19T12:00:00.000Z"),
      }),
    ).toBe(true);
    expect(
      orgHasSaasAccess({
        ...NEW_ORG,
        trial_ends_at: "2026-12-20T00:00:00.000Z",
        now: Date.parse("2026-12-21T12:00:00.000Z"),
      }),
    ).toBe(false);
  });

  it("ouvre les organisations existantes (avant le 13/12/2026)", () => {
    expect(orgHasSaasAccess({ created_at: "2026-11-01T00:00:00.000Z" })).toBe(true);
    expect(orgHasSaasAccess({})).toBe(true);
    expect(saasTrialSeatLimitApplies({ created_at: "2026-11-01T00:00:00.000Z" })).toBe(false);
  });

  it("laisse l’essai 30 jours sur un compte client déjà ouvert", () => {
    const inolya = {
      created_at: "2026-11-01T00:00:00.000Z",
      now: DURING_TRIAL,
      features: [
        { feature_key: "beyond_rh", is_enabled: true },
        { feature_key: "beyond_lms", is_enabled: true },
      ],
      super_admin_preview: true,
    };
    expect(isSaasTrialWindowOpen(inolya)).toBe(true);
    expect(shouldShowSaasTrialHint(inolya)).toBe(true);
    expect(saasTrialSeatLimitApplies(inolya)).toBe(false);
  });

  it("ouvre si une offre EDGE est déjà posée", () => {
    expect(
      orgHasSaasAccess({
        saas_access: false,
        edge_offer: "learning",
        created_at: "2026-12-13T14:00:00.000Z",
        now: AFTER_TRIAL,
      }),
    ).toBe(true);
    expect(
      saasTrialSeatLimitApplies({
        edge_offer: "learning",
        created_at: "2026-12-13T14:00:00.000Z",
        now: DURING_TRIAL,
      }),
    ).toBe(false);
  });

  it("offre la plateforme 1 an sans plafond ni essai FOMO", () => {
    const pps = {
      created_at: "2026-01-15T00:00:00.000Z",
      trial_ends_at: "2027-12-16T23:00:00.000Z",
      now: DURING_TRIAL,
    };
    expect(isSaasComplimentaryGrant(pps)).toBe(true);
    expect(isSaasComplimentaryGrantActive(pps)).toBe(true);
    expect(isSaasTrialActive(pps)).toBe(false);
    expect(shouldShowSaasTrialHint(pps)).toBe(false);
    expect(saasTrialSeatLimitApplies(pps)).toBe(false);
    expect(orgHasSaasAccess(pps)).toBe(true);
    expect(resolveSaasModules(pps)).toEqual({ rh: true, learning: true, recruitment: true });
    expect(
      orgHasSaasAccess({
        ...pps,
        now: Date.parse("2028-01-01T00:00:00.000Z"),
      }),
    ).toBe(false);
  });

  it("ouvre un module posé depuis Super, même sans paiement plateforme", () => {
    expect(
      orgHasSaasAccess({
        saas_access: false,
        created_at: "2026-12-13T14:00:00.000Z",
        now: AFTER_TRIAL,
        features: [{ feature_key: "beyond_rh", is_enabled: true }],
      }),
    ).toBe(true);
    expect(
      resolveSaasModules({
        saas_access: false,
        created_at: "2026-12-13T14:00:00.000Z",
        now: AFTER_TRIAL,
        features: [{ feature_key: "beyond_rh", is_enabled: true }],
      }),
    ).toEqual({ rh: true, learning: false, recruitment: false });
  });

  it("ferme LMS et Recrutement si Super a coupé un produit, même pendant l’essai", () => {
    const input = {
      created_at: "2026-12-13T14:00:00.000Z",
      now: DURING_TRIAL,
      features: [{ feature_key: "beyond_rh", is_enabled: false }],
    };
    expect(resolveSaasModules(input)).toEqual({ rh: false, learning: false, recruitment: false });
    expect(orgHasSaasAccess(input)).toBe(false);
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
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/formations/demander-surmesure/modules")).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/formations/demander-surmesure/zero")).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/formations/suivi")).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/pilotage")).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/compte")).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/abonnement")).toBe(true);
  });

  it("laisse l’accueil, l’équipe et les offres hors modules", () => {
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
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/metiers", { rh: false, learning: false, recruitment: false }, true)).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/besoins-competences", { rh: false, learning: false, recruitment: false }, true)).toBe(true);
    expect(isSaasLockedAllowedPath("/dashboard/entreprise/statistiques", { rh: false, learning: false, recruitment: false }, true)).toBe(false);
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

describe("saasTrialCountdown", () => {
  it("compte les jours restants", () => {
    const now = Date.parse("2026-12-16T12:00:00.000Z");
    const end = Date.parse("2026-12-28T18:00:00.000Z");
    const countdown = saasTrialCountdown(end, now);
    expect(countdown?.days).toBe(12);
    expect(countdown?.headline).toBe("Il vous reste 12 jours d’essai");
    expect(countdown?.urgent).toBe(false);
  });

  it("passe en urgent sous 3 jours", () => {
    const now = Date.parse("2026-12-16T12:00:00.000Z");
    const end = Date.parse("2026-12-17T15:00:00.000Z");
    const countdown = saasTrialCountdown(end, now);
    expect(countdown?.headline).toBe("Il vous reste 1 jour et 3 heures");
    expect(countdown?.urgent).toBe(true);
  });

  it("disparaît à l’échéance", () => {
    expect(saasTrialCountdown(Date.parse("2026-12-16T12:00:00.000Z"), Date.parse("2026-12-16T12:00:01.000Z"))).toBeNull();
  });
});
