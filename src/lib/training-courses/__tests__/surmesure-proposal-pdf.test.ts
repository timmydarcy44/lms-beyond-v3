import { describe, expect, it } from "vitest";
import { formatPriceHtPdf, proposalReference } from "@/lib/training-courses/proposal-view";
import { buildSurMesureProposalPdf } from "@/lib/training-courses/surmesure-proposal-pdf";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";

function course(overrides: Partial<SurMesureCourse> = {}): SurMesureCourse {
  return {
    id: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    title: "Gérer les conflits à l’accueil",
    short_description:
      "Les bons réflexes pour prévenir les tensions, les désamorcer et garder une relation sereine avec le public.",
    long_description: null,
    duration: "2 jours",
    level: "Intermédiaire",
    domain: null,
    prerequisites: "Une première expérience de l’accueil",
    specific_needs: "Les équipes d’accueil gèrent un public tendu au quotidien.",
    objectives: ["Repérer ce qui crée une tension", "Désamorcer avec les bons mots"],
    audience: ["Agents d’accueil"],
    skills: ["Communication non violente"],
    formats: ["Présentiel"],
    intra_price: 2400,
    inter_price: null,
    max_intra_participants: 10,
    badge_name: "Open Badge",
    program_structure: [
      {
        id: "s1",
        title: "Comprendre et prévenir",
        chapters: [
          {
            id: "c1",
            title: "Ce qui crée une tension",
            subchapters: [{ id: "sc1", title: "Signaux faibles" }],
          },
        ],
      },
      {
        id: "s2",
        title: "Agir et clôturer",
        chapters: [
          {
            id: "c2",
            title: "Les 4 étapes",
            subchapters: [{ id: "sc2", title: "Écouter" }],
          },
        ],
      },
    ],
    updated_at: "2026-12-01T00:00:00.000Z",
    created_at: "2026-12-01T00:00:00.000Z",
    proposed_at: "2026-12-01T00:00:00.000Z",
    trainer_name: "Jérôme Picot",
    proposal_eval_during: "Mises en situation",
    proposal_eval_after: "Open Badge",
    financing_modalities: "Entreprise et OPCO",
    ...overrides,
  };
}

describe("formatPriceHtPdf", () => {
  it("écrit 5 000 € avec une espace ASCII", () => {
    expect(formatPriceHtPdf(5000)).toBe("5 000 €");
    expect(formatPriceHtPdf(1000)).toBe("1 000 €");
    expect(formatPriceHtPdf(6000)).toBe("6 000 €");
  });
});

describe("proposalReference", () => {
  it("dérive une référence réelle, sans placeholder", () => {
    expect(proposalReference("a1b2c3d4-e5f6-7890", new Date("2026-12-01"))).toBe(
      "PF-2026-A1B2C3D4",
    );
  });
});

describe("buildSurMesureProposalPdf", () => {
  it("produit une plaquette multi-pages sans placeholders [X]", () => {
    const buf = buildSurMesureProposalPdf({
      course: course(),
      organizationName: "Printngo",
    });
    const header = buf.subarray(0, 5).toString("latin1");
    expect(header).toBe("%PDF-");
    const raw = buf.toString("latin1");
    expect(raw).not.toMatch(/\[X\]|PF-2026-XXX|TODO/i);
    expect(raw).toContain("/Subtype /Image");
    expect(raw).not.toContain("Byound.");
    expect(buf.length).toBeGreaterThan(8_000);
  });

  it("masque tarif et groupe absents", () => {
    const buf = buildSurMesureProposalPdf({
      course: course({
        intra_price: null,
        max_intra_participants: null,
        badge_name: null,
        duration: "1 jour",
      }),
      organizationName: "Printngo",
    });
    expect(buf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
  });
});
