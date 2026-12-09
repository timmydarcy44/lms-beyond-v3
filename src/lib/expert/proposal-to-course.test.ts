import { describe, expect, it } from "vitest";
import { emptyProposalPedagogy } from "@/lib/expert/proposal-pedagogy";
import type { FormationProposal } from "@/lib/expert/formation-proposals";
import { catalogFormatsFromProposal, proposalCatalogRow } from "@/lib/expert/proposal-to-course";

function proposal(partial: Partial<FormationProposal> = {}): FormationProposal {
  return {
    id: "p1",
    expertId: "e1",
    expertName: "Ada",
    title: "Les bases des LLM",
    presentation: "Les équipes apprennent à cadrer un usage de LLM en entreprise.",
    objectives: "Cadrer un cas d'usage",
    prerequisites: "Aucun",
    audience: "Managers",
    content: "Journée 1",
    program: [],
    priceEur: 3600,
    durationLabel: "2 jours",
    domain: "IA",
    indicativePriceHt: null,
    formats: ["En entreprise", "Visio"],
    status: "approved",
    reviewNote: null,
    createdAt: "2026-01-01",
    reviewedAt: "2026-01-02",
    coverUrl: "https://example.com/cover.jpg",
    publicSlug: "les-bases-des-llm",
    durationDays: 2,
    catalogCourseId: null,
    tagline: "Cadrer un usage de LLM.",
    themeExperience: null,
    aiReview: null,
    pedagogy: {
      ...emptyProposalPedagogy(),
      outcomeLevel: "intermediaire",
      skills: [{ skill: "Prompting", level: 3, evaluation: "Mise en situation" }],
      pedagogicalModality: "presentiel",
      pedagogicalModalityDetail: "Ateliers",
      methods: ["Mises en situation"],
      recognition: "badge_request",
    },
    ...partial,
  };
}

const expert = {
  id: "e1",
  name: "Ada Lovelace",
  firstName: "Ada",
  lastName: "Lovelace",
  headline: "IA",
  photoUrl: null,
};

describe("proposalCatalogRow", () => {
  it("mappe les formats catalogue, un tarif intra fixe et aucune Open Badge", () => {
    expect(catalogFormatsFromProposal(["En entreprise", "Visio", "E-learning"])).toEqual([
      "Présentiel",
      "Distanciel synchrone",
      "E-learning",
    ]);
    const row = proposalCatalogRow({ proposal: proposal(), expert, slug: "les-bases-des-llm" });
    expect(row.title).toBe("Les bases des LLM");
    expect(row.duration).toBe("2 jours");
    expect(row.intra_price).toBe(3600);
    expect(row.price_on_quote).toBe(false);
    expect(row.recognition_type).toBe("attestation_fin");
    expect(row.badge_name).toBeNull();
    expect(row.badge_class_id).toBeNull();
    expect(row.recognition_detail).toMatch(/Attestation de fin de formation/);
    expect(row.recognition_detail).not.toMatch(/Open Badge/i);
  });
});
