import { describe, expect, it } from "vitest";
import { isVisibleClientDocument } from "@/lib/entreprise/contract-documents";

describe("isVisibleClientDocument", () => {
  it("n’expose devis et convention que s’ils ont été envoyés", () => {
    expect(isVisibleClientDocument({ kind: "devis", sentAt: null })).toBe(false);
    expect(isVisibleClientDocument({ kind: "convention", sentAt: null })).toBe(false);
    expect(isVisibleClientDocument({ kind: "devis", sentAt: "2026-12-02T10:00:00.000Z" })).toBe(
      true,
    );
    expect(isVisibleClientDocument({ kind: "invoice" })).toBe(true);
  });
});
