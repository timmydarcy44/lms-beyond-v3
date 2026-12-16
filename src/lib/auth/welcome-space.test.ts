import { describe, expect, it } from "vitest";
import {
  hasShownWelcomeToday,
  lastSpaceFromCookieHeader,
  markWelcomeShown,
  pickLastOrPrimarySpace,
  sanitizeSpaceHref,
  welcomeFirstName,
  welcomeHeadline,
  welcomeMomentMessage,
  welcomeInitials,
  welcomeLogoUrl,
  welcomeSpaceLabel,
  welcomeUsesOrgLogo,
  BYOUND_WELCOME_LOGO_URL,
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

  it("choisit le message selon l’heure à Paris", () => {
    expect(welcomeMomentMessage(new Date("2026-12-16T08:00:00+01:00"))).toBe("Belle journée.");
    expect(welcomeMomentMessage(new Date("2026-12-16T14:00:00+01:00"))).toBe("Bon après-midi.");
    expect(welcomeMomentMessage(new Date("2026-12-16T20:00:00+01:00"))).toBe("Bonne soirée.");
    expect(welcomeMomentMessage(new Date("2026-12-16T23:30:00+01:00"))).toBe("Bonne nuit.");
  });

  it("met Byound pour Timmy, Jérôme, Jessica et l’école, le logo client pour les collabs", () => {
    const inolya = "https://example.test/inolya.png";
    expect(
      welcomeLogoUrl({
        email: "timmydarcy44@gmail.com",
        destination: "/super",
        isStaff: true,
        orgLogoUrl: inolya,
      }),
    ).toBe(BYOUND_WELCOME_LOGO_URL);
    expect(
      welcomeLogoUrl({
        email: "jerome.picot@byound.fr",
        destination: "/dashboard/entreprise",
        orgLogoUrl: inolya,
      }),
    ).toBe(BYOUND_WELCOME_LOGO_URL);
    expect(
      welcomeLogoUrl({
        email: "contentin.cabinet@gmail.com",
        destination: "/super",
        orgLogoUrl: inolya,
      }),
    ).toBe(BYOUND_WELCOME_LOGO_URL);
    expect(
      welcomeLogoUrl({
        email: "ines@example.fr",
        destination: "/dashboard/apprenant",
        orgLogoUrl: inolya,
      }),
    ).toBe(BYOUND_WELCOME_LOGO_URL);
    expect(
      welcomeLogoUrl({
        email: "stephanie.postel@inolya.fr",
        destination: "/dashboard/entreprise",
        orgLogoUrl: inolya,
      }),
    ).toBe(inolya);
    expect(
      welcomeLogoUrl({
        email: "collab@inolya.fr",
        destination: "/dashboard/salarie",
        orgLogoUrl: inolya,
      }),
    ).toBe(inolya);
    expect(welcomeUsesOrgLogo({ email: "ines@example.fr", destination: "/dashboard/ecole" })).toBe(false);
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
