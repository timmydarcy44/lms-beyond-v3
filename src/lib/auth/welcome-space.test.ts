import { describe, expect, it } from "vitest";
import {
  hasShownWelcomeToday,
  lastSpaceFromCookieHeader,
  markWelcomeShown,
  pickLastOrPrimarySpace,
  sanitizeSpaceHref,
  welcomeFirstName,
  welcomeHeadline,
  welcomeInitials,
  welcomeSpaceLabel,
} from "./welcome-space";

describe("welcome-space", () => {
  it("n’utilise jamais l’e-mail comme prénom", () => {
    expect(welcomeFirstName({ profileFirstName: "  timmy " })).toBe("Timmy");
    expect(welcomeFirstName({ profileFirstName: "STEPHANIE" })).toBe("Stephanie");
    expect(welcomeFirstName({})).toBeNull();
  });

  it("compose le titre Bonjour + prénom", () => {
    expect(welcomeHeadline(true, null)).toBe("Bon retour");
    expect(welcomeHeadline(false, "Timmy")).toBe("Bonjour Timmy");
    expect(welcomeHeadline(true, "Stéphanie")).toBe("Bonjour Stéphanie");
  });

  it("étiquette l’espace de destination", () => {
    expect(welcomeSpaceLabel("/super", "PPS")).toBe("Byound Control");
    expect(welcomeSpaceLabel("/dashboard/salarie", "PPS")).toBe("Espace salarié · PPS");
    expect(welcomeSpaceLabel("/dashboard/entreprise", null)).toBe("Espace entreprise · Byound");
    expect(welcomeSpaceLabel("/dashboard/tuteur", "X")).toBe("Espace tuteur · Byound");
    expect(welcomeSpaceLabel("/dashboard/apprenant", null)).toBe("Espace apprenant · Byound");
  });

  it("initiales sans e-mail", () => {
    expect(welcomeInitials("Timmy", "Darcy")).toBe("TD");
    expect(welcomeInitials("Timmy", null)).toBe("TI");
    expect(welcomeInitials(null, null)).toBe("B");
  });

  it("préfère le dernier espace connu", () => {
    expect(
      pickLastOrPrimarySpace(
        ["/dashboard/salarie", "/dashboard/tuteur"],
        "/dashboard/tuteur",
        "/dashboard/salarie",
      ),
    ).toBe("/dashboard/tuteur");
  });

  it("lit le cookie du dernier espace", () => {
    expect(lastSpaceFromCookieHeader("a=1; byound_last_space=%2Fdashboard%2Fsalarie")).toBe(
      "/dashboard/salarie",
    );
    expect(sanitizeSpaceHref("https://evil.test")).toBeNull();
    expect(sanitizeSpaceHref("/dashboard")).toBe("/dashboard");
    expect(sanitizeSpaceHref("/super/agenda")).toBe("/super");
  });

  it("mémorise un affichage par jour", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    };
    expect(hasShownWelcomeToday("u1", "2026-12-06", storage)).toBe(false);
    markWelcomeShown("u1", "2026-12-06", storage);
    expect(hasShownWelcomeToday("u1", "2026-12-06", storage)).toBe(true);
    expect(hasShownWelcomeToday("u1", "2026-12-07", storage)).toBe(false);
  });
});
