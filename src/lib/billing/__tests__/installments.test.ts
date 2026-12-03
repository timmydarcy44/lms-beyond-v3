import { describe, expect, it } from "vitest";
import { nextInvoiceInstallment } from "@/lib/billing/installments";

const quote = { htCents: 500_000, tvaCents: 0, ttcCents: 500_000 };

describe("nextInvoiceInstallment", () => {
  it("facture 100 % pour un professionnel", () => {
    const next = nextInvoiceInstallment(quote, 0, "professionnel");
    expect(next?.kind).toBe("full");
    expect(next?.htCents).toBe(500_000);
  });

  it("facture 30 % à la création pour un particulier", () => {
    const first = nextInvoiceInstallment(quote, 0, "particulier");
    expect(first?.kind).toBe("deposit");
    expect(first?.htCents).toBe(150_000);
    expect(first?.remainingHtCents).toBe(350_000);
  });

  it("facture le solde ensuite", () => {
    const second = nextInvoiceInstallment(quote, 150_000, "particulier");
    expect(second?.kind).toBe("balance");
    expect(second?.htCents).toBe(350_000);
  });

  it("ne refacture pas un devis déjà soldé", () => {
    expect(nextInvoiceInstallment(quote, 500_000, "particulier")).toBeNull();
  });

  it("accepte un montant d’acompte saisi", () => {
    const custom = nextInvoiceInstallment(quote, 0, "particulier", { mode: "deposit", depositHtCents: 200_000 });
    expect(custom?.kind).toBe("deposit");
    expect(custom?.htCents).toBe(200_000);
    expect(custom?.remainingHtCents).toBe(300_000);
  });
});
