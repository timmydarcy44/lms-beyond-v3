import { describe, expect, it } from "vitest";
import { formatEuro } from "@/lib/money/format-euro";
import { buildOrgInvoicePdf } from "@/lib/billing/invoice-pdf";

describe("buildOrgInvoicePdf", () => {
  it("émet un PDF avec le numéro et un montant ASCII", () => {
    const buf = buildOrgInvoicePdf({
      number: "FAC00042",
      issuedAt: new Date("2026-12-02T10:00:00.000Z"),
      dueAt: new Date("2027-01-01T10:00:00.000Z"),
      objectLabel: "Formation sur-mesure",
      htCents: 500_000,
      tvaCents: 0,
      ttcCents: 500_000,
      vatMode: "formation_261_4_4",
      client: { name: "Printngo" },
    });
    expect(buf.length).toBeGreaterThan(800);
    const ascii = buf.toString("latin1");
    expect(ascii).toContain("FAC00042");
    expect(formatEuro(500_000)).toBe("5 000,00 €");
    expect(formatEuro(500_000)).not.toContain("\u202f");
  });
});
