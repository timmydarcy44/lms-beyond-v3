import { describe, expect, it } from "vitest";
import {
  centsOrNull,
  derivePaymentStatus,
  deriveQuoteStatus,
  groupKeyFor,
  remainingToPayCents,
  urgencyForGroup,
} from "./org-billing-model";

describe("org billing amounts", () => {
  it("n’invente pas un montant à 0 ou non numérique", () => {
    expect(centsOrNull(0)).toBeNull();
    expect(centsOrNull(null)).toBeNull();
    expect(centsOrNull("abc")).toBeNull();
    expect(centsOrNull(200000)).toBe(200000);
  });
});

describe("statuts", () => {
  it("dérive le devis seulement depuis signed/sent", () => {
    expect(deriveQuoteStatus({ sentAt: "2026-11-09T00:00:00Z" })).toBe("a_signer");
    expect(deriveQuoteStatus({ signedAt: "2026-11-10T00:00:00Z" })).toBe("signe");
    expect(deriveQuoteStatus({})).toBeNull();
    expect(deriveQuoteStatus({ quoteStatus: "refuse" })).toBe("refuse");
  });

  it("n’invente pas un paiement si rien n’est renseigné", () => {
    expect(derivePaymentStatus({})).toBeNull();
    expect(derivePaymentStatus({ status: "paid" })).toBe("payee");
    expect(derivePaymentStatus({ status: "issued", paidAt: null })).toBe("a_regler");
  });

  it("affiche « reste à régler » seulement si un statut existe", () => {
    expect(remainingToPayCents([{ paymentStatus: null, amountHtCents: 200000 }])).toBeNull();
    expect(
      remainingToPayCents([
        { paymentStatus: "a_regler", amountHtCents: 150000 },
        { paymentStatus: "payee", amountHtCents: 200000 },
      ]),
    ).toBe(150000);
  });
});

describe("groupement", () => {
  it("ne groupe pas une facture orpheline sur un titre", () => {
    expect(
      groupKeyFor({
        trainingCourseId: null,
        dossierId: null,
        id: "inv-1",
        kind: "invoice",
      }),
    ).toBe("loose:invoice:inv-1");
  });

  it("classe d’abord les devis à signer", () => {
    expect(
      urgencyForGroup({
        devis: {
          id: "1",
          kind: "devis",
          dossierId: "d",
          trainingCourseId: null,
          title: "X",
          number: null,
          issuedAt: "2026-11-09",
          amountHtCents: 100,
          amountTvaCents: null,
          amountTtcCents: null,
          quoteStatus: "a_signer",
          paymentStatus: null,
          dueDate: null,
          href: "/",
          signHref: null,
        },
        convention: null,
        invoice: null,
      }),
    ).toBe("a_signer");
  });
});
