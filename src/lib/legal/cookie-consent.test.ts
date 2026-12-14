import { describe, expect, it } from "vitest";
import { parseCookieConsent } from "./cookie-consent";

describe("parseCookieConsent", () => {
  it("accepte un choix valide", () => {
    const raw = JSON.stringify({
      v: 1,
      necessary: true,
      analytics: true,
      marketing: false,
      updatedAt: "2026-12-14T00:00:00.000Z",
    });
    expect(parseCookieConsent(raw)).toMatchObject({ analytics: true, marketing: false });
  });

  it("ignore une version inconnue", () => {
    expect(parseCookieConsent(JSON.stringify({ v: 99, analytics: true, marketing: true }))).toBeNull();
  });
});
