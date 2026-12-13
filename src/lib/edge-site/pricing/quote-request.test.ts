import { describe, expect, it } from "vitest";
import {
  encodeQuoteNotes,
  parseQuoteSnapshotFromNotes,
  snapshotFromInput,
} from "@/lib/edge-site/pricing/quote-request";

describe("saas quote snapshot", () => {
  it("sérialise et relit la configuration du configurateur", () => {
    const snapshot = snapshotFromInput({
      employees: 120,
      rh: true,
      learning: { enabled: true, learners: 120 },
      recruitment: { enabled: true, plan: "pro" },
      commitment: "annual",
    });
    const notes = encodeQuoteNotes(snapshot, {
      companyName: "Inolya",
      contactName: "Marie Test",
      email: "marie@inolya.test",
      phone: "0612345678",
    });
    const parsed = parseQuoteSnapshotFromNotes(notes);
    expect(parsed?.quote.monthlyCents).toBe(218_900);
    expect(parsed?.input.employees).toBe(120);
  });

  it("conserve une négociation et relit le JSON malgré le numéro de devis", () => {
    const snapshot = snapshotFromInput(
      {
        employees: 120,
        rh: true,
        learning: { enabled: true, learners: 120 },
        recruitment: { enabled: true, plan: "pro" },
        commitment: "annual",
      },
      { overrides: { rh: 80_000 } },
    );
    expect(snapshot.quote.monthlyCents).toBe(199_900);
    const notes = `${encodeQuoteNotes(snapshot, {
      companyName: "Inolya",
      contactName: "Marie Test",
      email: "marie@inolya.test",
      phone: "0612345678",
    })}\nSAAS_QUOTE_NUMBER:DEV-SAAS-2026-0007`;
    const parsed = parseQuoteSnapshotFromNotes(notes);
    expect(parsed?.overrides?.rh).toBe(80_000);
    expect(parsed?.quote.monthlyCents).toBe(199_900);
  });
});
