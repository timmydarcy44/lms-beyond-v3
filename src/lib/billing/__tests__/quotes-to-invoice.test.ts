import { describe, expect, it } from "vitest";
import { vatModeFromAmounts } from "@/lib/billing/amounts";
import { quoteIssueGate } from "@/lib/billing/installments";
import { defaultBuyerKindForAccount } from "@/lib/billing/installments";
import { isUsableDevisRow } from "@/lib/billing/quotes-to-invoice";

describe("quoteIssueGate", () => {
  it("autorise un professionnel seulement après convention envoyée", () => {
    expect(
      quoteIssueGate({
        hasDevis: true,
        conventionSentAt: "2026-12-02T10:00:00.000Z",
        amountHtCents: 500_000,
        billedHtCents: 0,
        buyerKind: "professionnel",
      }).canIssue,
    ).toBe(true);
    expect(
      quoteIssueGate({
        hasDevis: true,
        conventionSentAt: null,
        amountHtCents: 500_000,
        billedHtCents: 0,
        buyerKind: "professionnel",
      }).blockedReason,
    ).toMatch(/convention/i);
  });

  it("autorise un particulier sans convention, à 30 %", () => {
    const gate = quoteIssueGate({
      hasDevis: true,
      conventionSentAt: null,
      amountHtCents: 500_000,
      billedHtCents: 0,
      buyerKind: "particulier",
    });
    expect(gate.canIssue).toBe(true);
    expect(gate.installment?.htCents).toBe(150_000);
  });

  it("bloque un devis déjà soldé", () => {
    expect(
      quoteIssueGate({
        hasDevis: true,
        conventionSentAt: "2026-12-02T10:00:00.000Z",
        amountHtCents: 500_000,
        billedHtCents: 500_000,
        buyerKind: "professionnel",
      }).canIssue,
    ).toBe(false);
  });
});

describe("isUsableDevisRow", () => {
  it("ignore un devis Qualiopi signé sans fichier ni numéro", () => {
    expect(
      isUsableDevisRow({ kind: "devis", status: "signed", quote_number: null, sent_at: null }),
    ).toBe(false);
    expect(isUsableDevisRow({ kind: "devis", quote_number: "DEV-2026-0001" })).toBe(true);
  });
});

describe("defaultBuyerKindForAccount", () => {
  it("traite un BtoC sans SIRET comme particulier", () => {
    expect(defaultBuyerKindForAccount({ name: "BtoC · Anais BOUQUEREL", siret: null })).toBe(
      "particulier",
    );
    expect(defaultBuyerKindForAccount({ name: "ACME", siret: "13070905800017" })).toBe(
      "professionnel",
    );
  });
});

describe("vatModeFromAmounts", () => {
  it("ne invente pas 20 % si le devis est à 0", () => {
    expect(vatModeFromAmounts(500_000, 0)).toBe("formation_261_4_4");
    expect(vatModeFromAmounts(500_000, 100_000)).toBe("standard_20");
  });
});
