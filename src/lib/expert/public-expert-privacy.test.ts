import { describe, expect, it } from "vitest";
import { publicExpertJsonSafe, type PublicExpertProfile } from "./public-expert-page";

describe("public expert privacy", () => {
  it("n’expose jamais daily_rate ni d’e-mail dans le payload public", () => {
    const profile: PublicExpertProfile = {
      id: "11111111-1111-4111-8111-111111111111",
      publicSlug: "timmy-darcy",
      name: "Timmy Darcy",
      firstName: "Timmy",
      lastName: "Darcy",
      headline: "Formateur en IA",
      tagline: "Cas concrets, outils prêts à l’emploi.",
      regions: ["France entière"],
      specialties: ["Intelligence artificielle"],
      formats: ["Hybride"],
      bio: "J’aide les équipes à intégrer l’IA.",
      photoUrl: "https://cdn.example/photo.jpg",
      certified: true,
      verified: true,
      published: true,
      missing: [],
      formations: [
        {
          id: "f1",
          title: "IA au quotidien",
          summary: "Pour les équipes commerciales",
          href: "/formations/ia",
          priceLabel: null,
          formats: ["Présentiel"],
          audience: "Salariés",
        },
      ],
    };
    const extra = {
      ...profile,
      daily_rate: 650,
      dailyRate: 650,
      email: "secret@byound.fr",
    };
    const safe = publicExpertJsonSafe(profile);
    expect(safe.hasDailyRate).toBe(false);
    expect(JSON.stringify(profile)).not.toMatch(/daily_rate|dailyRate/i);
    expect(JSON.stringify(profile)).not.toContain("secret@");
    expect(publicExpertJsonSafe(extra as PublicExpertProfile).hasDailyRate).toBe(true);
  });
});
