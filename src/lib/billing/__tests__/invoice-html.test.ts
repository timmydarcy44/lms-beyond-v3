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

describe("buildFactureHtmlDocument", () => {
  it("suit le gabarit Byound (hero, formation, détail HT, NDA) pour un acompte particulier", () => {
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
    expect(html).toContain('name="color-scheme" content="light"');
    expect(html).toContain("background:#fff");
    expect(html).toContain('alt="Byound"');
    expect(html).toContain("data:image/png;base64,");
    expect(html).toContain("À régler");
    expect(html).toContain("Acompte 30 %");
    expect(html).toContain("1 forfait");
    expect(html).toContain("IA générative");
    expect(html).toContain("Distanciel");
    expect(html).toContain("Anaïs Bouquerel");
    expect(html).toContain("1 500,00 €");
    expect(html).toContain("Exonérée");
    expect(html).not.toContain("[NDA]");
    expect(html).not.toContain("[X]");
    expect(html).toContain("28 14 05026 14");
    expect(html).toContain("Déclaration d'activité enregistrée sous le n°");
    expect(html).not.toContain("QR code");
    expect(html).not.toContain("Payer par virement");
  });

  it("affiche la subrogation OPCO sans inventer SIREN ni dossier", () => {
    const installment = nextInvoiceInstallment(
      { htCents: 200_000, tvaCents: 40_000, ttcCents: 240_000 },
      0,
      "professionnel",
    );
    const html = buildFactureHtmlDocument(
      {
        ...ctx,
        dossier: { ...ctx.dossier, funding_type: "opco", contact_name: null },
        organization: { ...ctx.organization, name: "Printngo", opco_name: "Akto" },
      } as DossierDocContext,
      {
        number: "FAC00003",
        issuedAt: new Date("2026-12-02T10:00:00.000Z"),
        dueAt: new Date("2027-01-01T10:00:00.000Z"),
        buyerKind: "professionnel",
        installment: installment!,
        vatMode: "standard_20",
        billedToOpcoName: "Akto",
        subrogation: { entreprise: "Printngo", siren: null, dossier: null },
      },
    );
    expect(html).toContain("Facturé à (OPCO)");
    expect(html).toContain("Akto");
    expect(html).toContain("Subrogation");
    expect(html).toContain("Printngo");
    expect(html).toContain("TVA 20 %");
    expect(html).not.toContain("[SIREN");
    expect(html).not.toContain("[N° de dossier]");
  });
});
