import { describe, expect, it } from "vitest";
import { buildDevisHtmlDocument } from "@/lib/formation-documents/devis-html";
import type { DossierDocContext } from "@/lib/formation-documents/context";

const ctx = {
  dossier: {
    id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    organization_id: "o1",
    training_course_id: null,
    course_title: "Les fondamentaux de la neuroéducation",
    amount_ht_cents: 122_500,
    amount_tva_cents: 24_500,
    amount_ttc_cents: 147_000,
    contact_name: "Anaïs Bouquerel",
    contact_email: null,
    contact_phone: null,
    modality_intra_inter: "inter",
    modality_presence: "distanciel",
    funding_type: null,
    opco_name: null,
    session_id: null,
    status: "open",
    is_specimen: false,
    notes: "Assignation BtoC (payee_hors_site)",
  },
  organization: {
    id: "o1",
    name: "Anaïs Bouquerel",
    siret: null,
    siren: null,
    client_code: null,
    address_line: null,
    address_zip: null,
    address_city: null,
    address_country: "FR",
    opco_name: null,
  },
  course: {
    id: "c1",
    title: "Les fondamentaux de la neuroéducation",
    short_description: "Comprendre les bases des neurosciences appliquées à l’apprentissage.",
    duration: "2 jours",
    level: null,
    objectives: [],
    skills: [],
    prerequisites: null,
    audience: [],
    program_structure: [],
  },
  session: { title: "Les fondamentaux de la neuroéducation", location_label: null },
  slots: [],
  participants: [],
  of: {
    legal_name: "SAS Byound Business",
    nda: null,
    siret: null,
    siren: null,
    vat_intra: null,
    address_line: null,
    address_city: null,
    address_zip: null,
    address_country: null,
  },
} as unknown as DossierDocContext;

describe("buildDevisHtmlDocument", () => {
  it("suit le gabarit devis Byound avec le logo officiel", () => {
    const { html, quoteNumber } = buildDevisHtmlDocument(ctx, {
      issuedAt: new Date("2026-12-03T10:00:00.000Z"),
    });
    expect(quoteNumber).toMatch(/^DEV-/);
    expect(html).toContain("Devis");
    expect(html).toContain("En attente de signature");
    expect(html).toContain('alt="Byound"');
    expect(html).toContain("data:image/png;base64,");
    expect(html).toContain("Formation proposée");
    expect(html).toContain("Ce qui est inclus");
    expect(html).toContain("Bon pour accord");
    expect(html).toContain("1 forfait");
    expect(html).toContain("1 470,00 €");
    expect(html).toContain("1 225,00 €");
    expect(html).toContain("TVA 20 %");
    expect(html).toContain("Proposé à");
    expect(html).toContain("28 14 05026 14");
    expect(html).not.toContain("[X]");
    expect(html).not.toContain("[NDA");
    expect(html).not.toContain("Jusqu’à");
    expect(html).not.toContain("Open Badge");
    expect(html).not.toContain("qrserver");
    expect(html).not.toContain("Finançable par votre OPCO");
  });

  it("affiche le financement OPCO seulement s’il est réel", () => {
    const { html } = buildDevisHtmlDocument(
      {
        ...ctx,
        dossier: { ...ctx.dossier, funding_type: "opco" },
        organization: { ...ctx.organization, name: "Printngo", opco_name: "Akto" },
      } as DossierDocContext,
      { issuedAt: new Date("2026-12-03T10:00:00.000Z") },
    );
    expect(html).toContain("Finançable par Akto");
    expect(html).not.toContain("[SIREN");
  });
});
