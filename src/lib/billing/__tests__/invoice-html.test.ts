import { describe, expect, it } from "vitest";
import { nextInvoiceInstallment } from "@/lib/billing/installments";
import { buildFactureHtmlDocument } from "@/lib/billing/invoice-html";
import type { DossierDocContext } from "@/lib/formation-documents/context";

const ctx = {
  dossier: {
    id: "d1",
    organization_id: "o1",
    training_course_id: null,
    course_title: "IA générative",
    amount_ht_cents: 500_000,
    amount_tva_cents: 0,
    amount_ttc_cents: 500_000,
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
    title: "IA générative",
    short_description: "Utiliser l’IA au quotidien.",
    duration: "2 jours",
    level: null,
    objectives: ["Rédiger des prompts utiles"],
    skills: [],
    prerequisites: null,
    audience: ["Salariés"],
    program_structure: [{ title: "Prompts", chapters: [{ title: "Bases", subchapters: [] }] }],
  },
  session: { title: "IA générative", location_label: null },
  slots: [],
  participants: [],
  of: { legal_name: "SAS Byound Business", nda: null, siret: null, siren: null, vat_intra: null, address_line: null, address_city: null, address_zip: null, address_country: null },
} as unknown as DossierDocContext;

describe("buildFactureHtmlDocument", () => {
  it("reprend le gabarit devis et affiche l’acompte 30 % particulier", () => {
    const installment = nextInvoiceInstallment(
      { htCents: 500_000, tvaCents: 0, ttcCents: 500_000 },
      0,
      "particulier",
    );
    expect(installment).toBeTruthy();
    const html = buildFactureHtmlDocument(ctx, {
      number: "APERÇU",
      issuedAt: new Date("2026-12-03T10:00:00.000Z"),
      dueAt: new Date("2027-01-02T10:00:00.000Z"),
      quoteNumber: "DEV-TEST",
      buyerKind: "particulier",
      installment: installment!,
      vatMode: "formation_261_4_4",
      preview: true,
    });
    expect(html).toContain("Facture");
    expect(html).toContain("Acompte 30 %");
    expect(html).toContain("Prix unit. TTC");
    expect(html).toContain("Prix formation");
    expect(html).toContain("TTC");
    expect(html).toContain("Anaïs Bouquerel");
    expect(html).toContain("1 500,00 €");
    expect(html).toContain("Qui");
    expect(html).toContain("Quoi");
    expect(html).toContain("Comment");
    expect(html).toContain("Contenu");
    expect(html).toContain("Prompts");
    expect(html).toContain("Distanciel");
    expect(html).toContain("28 14 05026 14");
    expect(html).toContain("Déclaration d'activité enregistrée sous le n°");
    expect(html).toContain("Formation vendue");
  });
});
