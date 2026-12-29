import { describe, expect, it } from "vitest";
import { buildCareInvoiceHtml, careVatNotice } from "@/lib/expert/care-invoice";
import { nextSeqFromNumbers, resolveCareInvoiceIssuer } from "@/lib/expert/care-invoice-issuer";

describe("care invoice mentions", () => {
  it("uses the auto-entrepreneur legal phrase when not VAT liable", () => {
    expect(careVatNotice(false)).toBe("TVA non applicable, article 293 B du CGI.");
    expect(careVatNotice(null)).toBe("TVA non applicable, article 293 B du CGI.");
  });

  it("uses 20% VAT when liable", () => {
    expect(careVatNotice(true)).toBe("TVA 20 %.");
  });

  it("renders issuer, client and VAT in the HTML preview", () => {
    const html = buildCareInvoiceHtml({
      invoiceNumber: "1",
      expertName: "Jade Martin",
      expertEmail: "jade@example.com",
      legalName: "Jade Martin EI",
      siret: "12345678901234",
      legalAddress: "12 rue des Lilas\n75011 Paris",
      legalPhone: "01 23 45 67 89",
      vatLiable: false,
      clientFirstName: "Léa",
      clientLastName: "Dupont",
      clientEmail: "lea@example.com",
      clientAddressLine: "1 avenue Victor Hugo",
      clientPostalCode: "69002",
      clientCity: "Lyon",
      lines: [{ label: "Séance", cents: 9000 }],
    });
    expect(html).toContain("BYOUND CARE");
    expect(html).toContain("Jade Martin");
    expect(html).toContain("Jade Martin EI");
    expect(html).toContain("N° 1");
    expect(html).toContain("Facture émise par Jade Martin EI");
    expect(html).toContain("SIRET 123 456 789 01234");
    expect(html).toContain("12 rue des Lilas");
    expect(html).toContain("Tél. 01 23 45 67 89");
    expect(html).toContain("Léa Dupont");
    expect(html).toContain("TVA non applicable, article 293 B du CGI.");
    expect(html).not.toContain("TVA 20 %");
  });

  it("shows HT / TVA 20% when liable", () => {
    const html = buildCareInvoiceHtml({
      invoiceNumber: "BYC-1",
      expertName: "Jade",
      clientFirstName: "A",
      clientLastName: "B",
      clientEmail: "a@b.fr",
      vatLiable: true,
      lines: [{ label: "Séance", cents: 12000 }],
    });
    expect(html).toContain("TVA 20 %");
    expect(html).toContain("Hors taxes");
    expect(html).toContain("100,00 €");
    expect(html).toContain("20,00 €");
    expect(html).toContain("120,00 €");
  });

  it("keeps Jessica’s and Anaïs’s legal identities separate, with their own 1, 2, 3…", () => {
    const jessica = resolveCareInvoiceIssuer({
      first_name: "Jessica",
      last_name: "Contentin",
      email: "contentin.cabinet@gmail.com",
    });
    expect(jessica.expertName).toBe("Jessica Contentin");
    expect(jessica.legalName).toBe("Jessica CONTENTIN");
    expect(jessica.siret).toBe("981184898");

    const anais = resolveCareInvoiceIssuer({
      first_name: "Anaïs",
      last_name: "Bouquerel",
      email: "anais.bouquerel@byoundcare.fr",
      references: [
        {
          _type: "edge_registration_meta",
          legal_name: "Anaïs Bouquerel",
          siret: "12345678901234",
          legal_address: "10 rue de Caen, 14000 Caen",
        },
      ],
    });
    expect(anais.expertName).toBe("Anaïs Bouquerel");
    expect(anais.legalName).toBe("Anaïs Bouquerel");
    expect(anais.siret).toBe("12345678901234");
    expect(anais.legalName).not.toBe(jessica.legalName);

    const anaisBare = resolveCareInvoiceIssuer({
      first_name: "Anaïs",
      last_name: "Bouquerel",
      email: "anais.bouquerel@byoundcare.fr",
    });
    expect(anaisBare.siret).toBeNull();
    expect(anaisBare.legalName).toBe("Anaïs Bouquerel");
    expect(anaisBare.legalName).not.toBe(jessica.legalName);

    expect(nextSeqFromNumbers([])).toBe(1);
    expect(nextSeqFromNumbers(["BYC-2026", "RDV-abc"])).toBe(1);
    expect(nextSeqFromNumbers(["1", "2"])).toBe(3);
    expect(nextSeqFromNumbers(["1"])).toBe(2);
  });
});
