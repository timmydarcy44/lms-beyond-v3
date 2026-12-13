import { describe, expect, it } from "vitest";
import { buildQuote, computeLearning } from "@/lib/edge-site/pricing/quote";
import type { QuoteInput } from "@/lib/edge-site/pricing/types";

function input(partial: Partial<QuoteInput> & Pick<QuoteInput, "employees">): QuoteInput {
  return {
    rh: false,
    learning: { enabled: false, learners: 1 },
    recruitment: { enabled: false, plan: "pro" },
    commitment: "annual",
    ...partial,
  };
}

describe("Byound pricing quote", () => {
  it("120 collab., RH + Learning 120 + Recruitment Pro, annuel", () => {
    const quote = buildQuote(
      input({
        employees: 120,
        rh: true,
        learning: { enabled: true, learners: 120 },
        recruitment: { enabled: true, plan: "pro" },
      }),
    );
    expect(quote.monthlyCents).toBe(218_900);
    expect(quote.yearlyCents).toBe(2_626_800);
    expect(quote.needsQuote).toBe(false);
    expect(quote.lines.map((line) => line.monthlyCents)).toEqual([99_000, 90_000, 29_900]);
  });

  it("même cas, paiement annuel (−20 %)", () => {
    const quote = buildQuote(
      input({
        employees: 120,
        rh: true,
        learning: { enabled: true, learners: 120 },
        recruitment: { enabled: true, plan: "pro" },
        commitment: "prepaid",
      }),
    );
    expect(quote.monthlyCents).toBe(175_120);
    expect(quote.yearlyCents).toBe(2_101_440);
    expect(quote.lines.map((line) => line.monthlyCents)).toEqual([79_200, 72_000, 23_920]);
  });

  it("même cas, sans engagement", () => {
    const quote = buildQuote(
      input({
        employees: 120,
        rh: true,
        learning: { enabled: true, learners: 120 },
        recruitment: { enabled: true, plan: "pro" },
        commitment: "flexible",
      }),
    );
    expect(quote.monthlyCents).toBe(262_680);
    expect(quote.yearlyCents).toBe(3_152_160);
  });

  it("RH, 10 collab. / 11 collab.", () => {
    expect(buildQuote(input({ employees: 10, rh: true })).monthlyCents).toBe(6_900);
    expect(buildQuote(input({ employees: 11, rh: true })).monthlyCents).toBe(12_900);
  });

  it("RH, 1 001 collab. sur devis", () => {
    const quote = buildQuote(input({ employees: 1_001, rh: true }));
    expect(quote.lines[0]?.monthlyCents).toBeNull();
    expect(quote.needsQuote).toBe(true);
    expect(quote.monthlyCents).toBe(0);
  });

  it("Learning, 93 apprenants", () => {
    const quote = buildQuote(input({ employees: 93, learning: { enabled: true, learners: 93 } }));
    expect(quote.monthlyCents).toBe(74_400);
    expect(quote.learning).toMatchObject({ billedLicences: 93, spareLicences: 0, unitCents: 800 });
  });

  it("Learning, 94 apprenants recommande 100 licences", () => {
    const quote = buildQuote(input({ employees: 94, learning: { enabled: true, learners: 94 } }));
    expect(quote.monthlyCents).toBe(75_000);
    expect(quote.learning).toMatchObject({ billedLicences: 100, spareLicences: 6, unitCents: 750 });
  });

  it("Learning, 99 apprenants → 100 licences", () => {
    const quote = buildQuote(input({ employees: 99, learning: { enabled: true, learners: 99 } }));
    expect(quote.monthlyCents).toBe(75_000);
    expect(quote.learning?.billedLicences).toBe(100);
  });

  it("Learning, 233 apprenants sans changement de palier", () => {
    const quote = buildQuote(input({ employees: 233, learning: { enabled: true, learners: 233 } }));
    expect(quote.monthlyCents).toBe(174_750);
    expect(quote.learning?.billedLicences).toBe(233);
    expect(quote.learning?.spareLicences).toBe(0);
  });

  it("Learning, 245 apprenants → 250 licences à 7 €", () => {
    const quote = buildQuote(input({ employees: 245, learning: { enabled: true, learners: 245 } }));
    expect(quote.monthlyCents).toBe(175_000);
    expect(quote.learning).toMatchObject({ billedLicences: 250, spareLicences: 5, unitCents: 700 });
  });

  it("Learning, 480 apprenants → 500 licences à 6,50 €", () => {
    const quote = buildQuote(input({ employees: 480, learning: { enabled: true, learners: 480 } }));
    expect(quote.monthlyCents).toBe(325_000);
    expect(quote.learning).toMatchObject({ billedLicences: 500, spareLicences: 20, unitCents: 650 });
  });

  it("Learning, 923 / 924 apprenants", () => {
    const a = buildQuote(input({ employees: 923, learning: { enabled: true, learners: 923 } }));
    const b = buildQuote(input({ employees: 924, learning: { enabled: true, learners: 924 } }));
    expect(a.monthlyCents).toBe(599_950);
    expect(a.learning?.billedLicences).toBe(923);
    expect(b.monthlyCents).toBe(600_000);
    expect(b.learning?.billedLicences).toBe(1_000);
  });

  it("Learning, 2 500 apprenants sur devis", () => {
    const quote = buildQuote(input({ employees: 2_500, learning: { enabled: true, learners: 2_500 } }));
    expect(quote.lines[0]?.monthlyCents).toBeNull();
    expect(quote.needsQuote).toBe(true);
  });

  it("remise affichée pour 120 apprenants = 6,25 %", () => {
    const computed = computeLearning(120);
    expect(computed.kind).toBe("priced");
    if (computed.kind === "priced") {
      expect(computed.volumeDiscountPct).toBe(6.25);
    }
  });
});
