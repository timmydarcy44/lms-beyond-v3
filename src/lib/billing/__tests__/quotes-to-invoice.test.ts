import { describe, expect, it } from "vitest";
import { vatModeFromAmounts } from "@/lib/billing/amounts";
import { quoteIssueGate } from "@/lib/billing/quotes-to-invoice";

describe("quoteIssueGate", () => {
  it("autorise seulement après convention envoyée, devis présent, HT et sans facture", () => {
    expect(
      quoteIssueGate({
        hasDevis: true,
        conventionSentAt: "2026-12-02T10:00:00.000Z",
        amountHtCents: 500_000,
        invoiceId: null,
      }).canIssue,
    ).toBe(true);
    expect(
      quoteIssueGate({
        hasDevis: true,
        conventionSentAt: null,
        amountHtCents: 500_000,
        invoiceId: null,
      }).blockedReason,
    ).toMatch(/convention/i);
    expect(
      quoteIssueGate({
        hasDevis: true,
        conventionSentAt: "2026-12-02T10:00:00.000Z",
        amountHtCents: 500_000,
        invoiceId: "inv-1",
      }).canIssue,
    ).toBe(false);
  });
});

describe("vatModeFromAmounts", () => {
  it("ne invente pas 20 % si le devis est à 0", () => {
    expect(vatModeFromAmounts(500_000, 0)).toBe("formation_261_4_4");
    expect(vatModeFromAmounts(500_000, 100_000)).toBe("standard_20");
  });
});
