import { describe, expect, it } from "vitest";
import { decodeAgendaNextStep, encodeAgendaNextStep, formatAgendaNextStepLabel } from "./next-step";

describe("next-step", () => {
  it("encode et relit date et heure", () => {
    const packed = encodeAgendaNextStep("Envoyer la proposition", "2026-12-12", "10:00");
    expect(decodeAgendaNextStep(packed)).toEqual({
      title: "Envoyer la proposition",
      date: "2026-12-12",
      time: "10:00",
    });
  });

  it("affiche un libellé complet pour le CR", () => {
    expect(formatAgendaNextStepLabel("Relance", "2026-12-12", "10:00")).toBe("Relance · 2026-12-12 à 10:00");
  });
});
