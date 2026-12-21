import { describe, expect, it } from "vitest";
import { computePdcCockpit, type PdcCockpitInputAction } from "./pdc-cockpit";

const NOW = new Date("2026-10-15T12:00:00Z");

function action(partial: Partial<PdcCockpitInputAction> & Pick<PdcCockpitInputAction, "id" | "kind" | "funding" | "amountCents">): PdcCockpitInputAction {
  return {
    title: "Formation",
    source: partial.source ?? (partial.kind === "external" ? "external" : "byound"),
    date: "2026-06-01",
    participants: [],
    durationMinutes: null,
    ...partial,
  };
}

describe("computePdcCockpit", () => {
  it("sans enveloppe : pas de solde, pas de graphique, actions OPCO conservées", () => {
    const cockpit = computePdcCockpit(2026, "org-test", {
      now: NOW,
      budgetCents: null,
      activeEmployeeCount: 10,
      actions: [
        action({
          id: "opco-1",
          kind: "external",
          source: "external",
          funding: "opco",
          amountCents: 4_000_00,
          realized: true,
        }),
      ],
    });
    expect(cockpit.hasEnvelope).toBe(false);
    expect(cockpit.budgetCents).toBe(0);
    expect(cockpit.availableCents).toBe(0);
    expect(cockpit.chart).toBeNull();
    expect(cockpit.opcoCents).toBe(4_000_00);
    expect(cockpit.actions).toHaveLength(1);
  });

  it("dépassement : disponible négatif et overspend", () => {
    const cockpit = computePdcCockpit(2026, "org-test", {
      now: NOW,
      budgetCents: 10_000_00,
      activeEmployeeCount: 20,
      actions: [
        action({
          id: "inv-1",
          kind: "invoice",
          funding: "pdc",
          amountCents: 8_000_00,
          invoiceNumber: "F-1",
        }),
        action({
          id: "q-1",
          kind: "signed_quote",
          funding: "pdc",
          amountCents: 5_000_00,
          quoteNumber: "D-1",
        }),
      ],
    });
    expect(cockpit.consumedPdcCents).toBe(8_000_00);
    expect(cockpit.engagedPdcCents).toBe(5_000_00);
    expect(cockpit.availableCents).toBe(-3_000_00);
    expect(cockpit.overspendCents).toBe(3_000_00);
  });

  it("OPCO seul : n’impute pas l’enveloppe PDC", () => {
    const cockpit = computePdcCockpit(2026, "org-test", {
      now: NOW,
      budgetCents: 50_000_00,
      activeEmployeeCount: 8,
      actions: [
        action({
          id: "opco-1",
          kind: "invoice",
          funding: "opco",
          amountCents: 12_000_00,
        }),
      ],
    });
    expect(cockpit.consumedPdcCents).toBe(0);
    expect(cockpit.availableCents).toBe(50_000_00);
    expect(cockpit.opcoCents).toBe(12_000_00);
    expect(cockpit.fundingSlices).toEqual([{ key: "opco", cents: 12_000_00 }]);
    expect(cockpit.chart).toBeNull();
  });

  it("hors Byound seul : tuile autres, PDC intact si financement other", () => {
    const cockpit = computePdcCockpit(2026, "org-test", {
      now: NOW,
      budgetCents: 20_000_00,
      activeEmployeeCount: 8,
      actions: [
        action({
          id: "ext-1",
          kind: "external",
          source: "external",
          funding: "other",
          amountCents: 3_200_00,
          organism: "Cegos",
          realized: true,
        }),
      ],
    });
    expect(cockpit.otherCents).toBe(3_200_00);
    expect(cockpit.consumedPdcCents).toBe(0);
    expect(cockpit.availableCents).toBe(20_000_00);
    expect(cockpit.actions[0]?.subtitle).toBe("Hors Byound · Cegos");
  });

  it("année passée : le graphique va jusqu’à décembre", () => {
    const cockpit = computePdcCockpit(2025, "org-test", {
      now: NOW,
      budgetCents: 10_000_00,
      activeEmployeeCount: 5,
      actions: [
        action({
          id: "inv-2025",
          kind: "invoice",
          funding: "pdc",
          amountCents: 2_000_00,
          date: "2025-03-10",
        }),
      ],
    });
    expect(cockpit.chart?.currentMonth).toBe(11);
    expect(cockpit.chart?.months).toHaveLength(12);
    expect(cockpit.chart?.months[11]?.isFuture).toBe(false);
    expect(cockpit.chart?.months[11]?.consumedCumulative).toBe(2_000_00);
  });

  it("masque les KPI à 0 : pas de formations réalisées", () => {
    const cockpit = computePdcCockpit(2026, "org-test", {
      now: NOW,
      budgetCents: 10_000_00,
      activeEmployeeCount: 12,
      actions: [
        action({
          id: "q-1",
          kind: "signed_quote",
          funding: "pdc",
          amountCents: 1_000_00,
        }),
      ],
    });
    expect(cockpit.kpis.realizedCount).toBeNull();
    expect(cockpit.kpis.hours).toBeNull();
    expect(cockpit.kpis.trainedCount).toBeNull();
  });
});
