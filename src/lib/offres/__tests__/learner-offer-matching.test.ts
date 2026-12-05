import { describe, expect, it } from "vitest";
import type { PublicOffer } from "@/lib/offres/public-offers";
import {
  rankPublicOffersForLearner,
  scorePublicOfferForLearner,
} from "@/lib/offres/learner-offer-matching";
import { computeNextTier, scoreFromParts } from "@/lib/offres/offer-match-display";

function offer(partial: Partial<PublicOffer>): PublicOffer {
  return {
    slug: "assistant-commercial",
    title: "Assistant commercial",
    sector: "Commerce",
    sizeLabel: "PME",
    city: "Caen",
    contractType: "Alternance",
    duration: "12 mois",
    startLabel: "Septembre 2027",
    workMode: "Présentiel",
    hours: "35 h / semaine",
    payLabel: "",
    benefits: [],
    description: "Vente et suivi client.",
    missions: [],
    skills: ["Prospection", "CRM"],
    softSkills: ["Écoute"],
    steps: [],
    cursus: "NTC",
    publishedAt: "2026-12-01",
    ...partial,
  };
}

describe("scorePublicOfferForLearner", () => {
  it("monte le score quand les compétences et la ville correspondent", () => {
    const low = scorePublicOfferForLearner(offer({}), {
      city: "Le Havre",
      skills: ["Excel"],
      diplomas: [],
    });
    const high = scorePublicOfferForLearner(offer({}), {
      city: "Caen",
      skills: ["Prospection", "CRM", "Écoute"],
      diplomas: ["NTC"],
    });
    expect(high.score).toBeGreaterThan(low.score);
    expect(high.score).toBe(100);
    expect(high.matchedSkills).toEqual(["Prospection", "CRM", "Écoute"]);
    expect(high.have).toEqual(["Prospection", "CRM", "Écoute"]);
    expect(high.need).toEqual([]);
    expect(high.skills_have).toBe(3);
    expect(high.skills_total).toBe(3);
    expect(high.same_city).toBe(true);
    expect(high.cursus_compatible).toBe(true);
  });

  it("sépare have et need sur les compétences requises de l’offre", () => {
    const scored = scorePublicOfferForLearner(offer({ skills: ["Prospection", "CRM", "Négociation"], softSkills: [] }), {
      city: "Caen",
      skills: ["Prospection"],
      diplomas: [],
    });
    expect(scored.have).toEqual(["Prospection"]);
    expect(scored.need).toEqual(["CRM", "Négociation"]);
    expect(scored.skills_have).toBe(1);
    expect(scored.skills_total).toBe(3);
  });
});

describe("rankPublicOffersForLearner", () => {
  it("classe d’abord l’offre la plus proche du profil", () => {
    const ranked = rankPublicOffersForLearner(
      [
        offer({ slug: "paris", city: "Paris", skills: ["Comptabilité"], publishedAt: "2026-12-02" }),
        offer({ slug: "caen-vente", publishedAt: "2026-11-01" }),
      ],
      { city: "Caen", skills: ["Prospection"], diplomas: [] },
    );
    expect(ranked[0]?.slug).toBe("caen-vente");
    expect(ranked[0]?.href).toBe("/offres/caen-vente");
  });
});

describe("computeNextTier", () => {
  it("masque le bandeau si le meilleur match est déjà à 70 % ou plus", () => {
    expect(
      computeNextTier({
        match: 70,
        title: "Account Manager Junior",
        city: "Caen",
        have: ["CRM"],
        need: ["Négociation"],
        skills_have: 1,
        skills_total: 2,
        same_city: true,
        cursus_compatible: true,
      }),
    ).toBeNull();
  });

  it("calcule combien de compétences need il faut pour dépasser 60 %", () => {
    const match = scoreFromParts({
      skillsHave: 0,
      skillsTotal: 5,
      sameCity: true,
      cursusCompatible: false,
    });
    const tier = computeNextTier({
      match,
      title: "Business Developer",
      city: "Caen",
      have: [],
      need: ["A", "B", "C", "D", "E"],
      skills_have: 0,
      skills_total: 5,
      same_city: true,
      cursus_compatible: false,
    });
    expect(tier?.palier).toBe(60);
    expect(tier?.count).toBeGreaterThan(0);
    expect(tier?.skills.length).toBe(tier?.count);
  });
});
