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
});
