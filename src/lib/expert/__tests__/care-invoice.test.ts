import { describe, expect, it } from "vitest";
import { buildCareInvoiceHtml, careVatNotice } from "@/lib/expert/care-invoice";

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
      invoiceNumber: "BYC-20261227-ABCDEF",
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
    expect(html).toContain("Jade Martin EI");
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
});
