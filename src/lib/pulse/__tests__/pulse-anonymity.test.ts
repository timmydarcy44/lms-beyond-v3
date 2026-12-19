import { describe, expect, it } from "vitest";
import { applyKAndSubtraction, PULSE_K, suppressIfBelowK } from "@/lib/pulse/k-anonymity";
import { resolvePulseOrgId } from "@/lib/pulse/org";
import { launchAndCardsBlockedByCse, sharedIdentityColumns, employeePulseCardVisible, employeePulseNavVisible, enterprisePulseCardVisible } from "@/lib/pulse/visibility";
import { pulseHistoryReadableBy, pulseResponsesReadableByAuthenticated, PULSE_TABLES_WITHOUT_AUTH_SELECT } from "@/lib/pulse/rls";
import { PULSE_FIXED_QUESTIONS, PULSE_FORBIDDEN_TOPICS, PULSE_ROTATING_QUESTIONS } from "@/lib/pulse/questions";
import { encryptPulseHistory, decryptPulseHistory } from "@/lib/pulse/crypto";
import { canSendPulseMail } from "@/lib/pulse/mail-guard";

describe("colonnes communes", () => {
  it("ne partage que org_id et week entre participation et réponses", () => {
    expect(sharedIdentityColumns()).toEqual(["org_id", "week"]);
  });
});

describe("k-anonymat", () => {
  it("supprime une moyenne si n < 5", () => {
    expect(suppressIfBelowK(4, 3.2)).toEqual({ suppressed: true });
    expect(suppressIfBelowK(5, 3.26)).toEqual({ suppressed: false, value: 3.3 });
  });

  it("protège contre la soustraction (une équipe masquée + d’autres visibles)", () => {
    const out = applyKAndSubtraction([
      { key: "a", n: 3, sums: { mood: 9 } },
      { key: "b", n: 6, sums: { mood: 24 } },
      { key: "c", n: 7, sums: { mood: 28 } },
    ]);
    const hidden = out.filter((row) => row.suppressed);
    const visible = out.filter((row) => !row.suppressed);
    expect(hidden.some((row) => row.key === "a")).toBe(true);
    expect(hidden.some((row) => row.key === "b")).toBe(true);
    expect(visible).toHaveLength(1);
    expect(visible[0]?.key).toBe("c");
  });

  it("k vaut 5", () => {
    expect(PULSE_K).toBe(5);
  });
});

describe("RLS — intent", () => {
  it("interdit la lecture authenticated de pulse_responses", () => {
    expect(pulseResponsesReadableByAuthenticated()).toBe(false);
    expect(PULSE_TABLES_WITHOUT_AUTH_SELECT).toContain("pulse_responses");
  });

  it("interdit historique privé aux rôles entreprise et super admin", () => {
    expect(pulseHistoryReadableBy("entreprise", false)).toBe(false);
    expect(pulseHistoryReadableBy("super_admin", false)).toBe(false);
    expect(pulseHistoryReadableBy("admin_hr", true)).toBe(false);
    expect(pulseHistoryReadableBy("self", true)).toBe(true);
  });
});

describe("CSE", () => {
  it("bloque emails et cartes salariés tant que cse_confirmed = false", () => {
    expect(launchAndCardsBlockedByCse(false)).toBe(true);
    expect(
      employeePulseCardVisible({ enabled: true, cseConfirmed: false, hasAnswered: false, now: new Date("2026-12-07T10:00:00+01:00") }),
    ).toBe(false);
  });

  it("montre Pulse dans la nav collaborateur dès que l’org l’a activé", () => {
    expect(employeePulseNavVisible({ enabled: true })).toBe(true);
    expect(employeePulseNavVisible({ enabled: false })).toBe(false);
  });
});

describe("org Pulse collaborateur", () => {
  it("retombe sur la fiche employé ou le membership si company_id profil est vide", () => {
    expect(resolvePulseOrgId({ profileCompanyId: "org-a" })).toBe("org-a");
    expect(resolvePulseOrgId({ profileCompanyId: null, employeeCompanyId: "org-b" })).toBe("org-b");
    expect(resolvePulseOrgId({ membershipOrgId: "org-c" })).toBe("org-c");
    expect(resolvePulseOrgId({})).toBe(null);
  });
});

describe("cartes", () => {
  it("carte salarié lundi-vendredi tant que pas répondu", () => {
    const monday = new Date("2026-12-07T10:00:00+01:00");
    const saturday = new Date("2026-12-12T10:00:00+01:00");
    expect(employeePulseCardVisible({ enabled: true, cseConfirmed: true, hasAnswered: false, now: monday })).toBe(true);
    expect(employeePulseCardVisible({ enabled: true, cseConfirmed: true, hasAnswered: true, now: monday })).toBe(false);
    expect(employeePulseCardVisible({ enabled: true, cseConfirmed: true, hasAnswered: false, now: saturday })).toBe(false);
  });

  it("carte entreprise disparaît après vue et revient la semaine suivante", () => {
    expect(
      enterprisePulseCardVisible({
        enabled: true,
        cseConfirmed: true,
        seenThisWeek: true,
        previousWeekSuppressed: false,
      }),
    ).toBe(false);
    expect(
      enterprisePulseCardVisible({
        enabled: true,
        cseConfirmed: true,
        seenThisWeek: false,
        previousWeekSuppressed: false,
      }),
    ).toBe(true);
    expect(
      enterprisePulseCardVisible({
        enabled: true,
        cseConfirmed: true,
        seenThisWeek: false,
        previousWeekSuppressed: true,
      }),
    ).toBe(false);
  });
});

describe("questions", () => {
  it("n’aborde pas santé, sommeil, traitements, vie privée, démission", () => {
    const text = [...PULSE_FIXED_QUESTIONS, ...PULSE_ROTATING_QUESTIONS].map((q) => q.prompt.toLowerCase()).join(" ");
    for (const topic of PULSE_FORBIDDEN_TOPICS) {
      expect(text).not.toContain(topic);
    }
  });
});

describe("historique chiffré", () => {
  it("chiffre et déchiffre pour le salarié, pas en clair", () => {
    const blob = encryptPulseHistory("user-1", { mood: 4, note: "privé" });
    expect(blob).not.toContain("privé");
    expect(decryptPulseHistory("user-1", blob)).toEqual({ mood: 4, note: "privé" });
    expect(() => decryptPulseHistory("user-2", blob)).toThrow();
  });
});

describe("emails test", () => {
  it("n’envoie pas vers une adresse réelle depuis un org test", () => {
    expect(canSendPulseMail({ email: "rh@acme.fr", orgIsTest: true, isTestUser: true })).toBe(false);
    expect(canSendPulseMail({ email: "timmy+test@byound.fr", orgIsTest: true })).toBe(true);
  });

  it("envoie vers une adresse réelle depuis un org réel", () => {
    expect(canSendPulseMail({ email: "g.sibel@pps-nettoyage.fr", orgIsTest: false })).toBe(true);
    expect(canSendPulseMail({ email: "timmy+test@byound.fr", orgIsTest: false })).toBe(false);
  });
});
