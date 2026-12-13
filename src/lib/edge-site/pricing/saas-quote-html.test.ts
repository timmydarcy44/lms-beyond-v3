import { describe, expect, it } from "vitest";
import { amountsFromHt } from "@/lib/billing/amounts";
import { snapshotFromInput } from "@/lib/edge-site/pricing/quote-request";
import {
  appendSaasQuoteNumber,
  buildSaasQuoteHtml,
  buildSaasQuoteModules,
  nextSaasQuoteNumber,
  parseIssuedSaasQuoteNumber,
} from "@/lib/edge-site/pricing/saas-quote-html";

const input120 = {
  employees: 120,
  rh: true,
  learning: { enabled: true, learners: 120 },
  recruitment: { enabled: true, plan: "pro" as const },
  commitment: "annual" as const,
};

describe("saas quote pdf", () => {
  it("numérote DEV-SAAS-année-NNNN", () => {
    expect(nextSaasQuoteNumber(["DEV-SAAS-2026-0007", "DEV-SAAS-2025-0099"], 2026)).toBe(
      "DEV-SAAS-2026-0008",
    );
    expect(nextSaasQuoteNumber([], 2026)).toBe("DEV-SAAS-2026-0001");
    expect(parseIssuedSaasQuoteNumber("x\nSAAS_QUOTE_NUMBER:DEV-SAAS-2026-0007")).toBe(
      "DEV-SAAS-2026-0007",
    );
    expect(appendSaasQuoteNumber("notes", "DEV-SAAS-2026-0001")).toContain(
      "SAAS_QUOTE_NUMBER:DEV-SAAS-2026-0001",
    );
  });

  it("aligne le cas 120 collab. de l’exemple (HT, volume Learning, TVA 20 %)", () => {
    const snapshot = snapshotFromInput(input120);
    const modules = buildSaasQuoteModules(snapshot);
    expect(modules.map((row) => row.tag)).toEqual(["RH", "LEARNING", "RECRUITMENT"]);
    expect(modules[0]).toMatchObject({ puCents: 99_000, qte: 1, monthlyCents: 99_000, remise: 0 });
    expect(modules[1]).toMatchObject({
      puCents: 800,
      qte: 120,
      monthlyCents: 90_000,
    });
    expect(modules[1]?.remise).toBeCloseTo(0.0625);
    expect(modules[2]).toMatchObject({ puCents: 29_900, monthlyCents: 29_900 });
    expect(snapshot.quote.monthlyCents).toBe(218_900);
    expect(amountsFromHt(218_900, "standard_20")).toEqual({
      htCents: 218_900,
      tvaCents: 43_780,
      ttcCents: 262_680,
    });
  });

  it("génère un HTML Byound sans placeholders ni exonération formation", () => {
    const snapshot = snapshotFromInput(input120);
    const html = buildSaasQuoteHtml({
      quoteNumber: "DEV-SAAS-2026-0007",
      issuedAt: new Date("2026-12-13T12:00:00+01:00"),
      snapshot,
      client: { companyName: "Inolya", contactName: "Marie Test" },
    });
    expect(html).toContain("DEV-SAAS-2026-0007");
    expect(html).toContain("TVA 20 %");
    expect(html).toContain("contact@byound.fr");
    expect(html).toContain("130 709 058 00015");
    expect(html).toContain("FR30130709058");
    expect(html).toContain("5 000 €");
    expect(html).toContain("Inolya");
    expect(html).not.toContain("wordmark");
    expect(html).toContain("À l’attention de Marie Test");
    expect(html).not.toContain("SIREN [");
    expect(html).not.toContain("[X]");
    expect(html).not.toContain("[SIRET]");
    expect(html).not.toContain("261-4-4");
    expect(html).not.toContain("hébergement à préciser");
    expect(html).not.toContain("RCS ");
  });
});
