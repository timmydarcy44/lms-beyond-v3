import { describe, expect, it } from "vitest";
import {
  appointmentReason,
  enrichAppointmentLabels,
  formatAgendaClientName,
  sessionMatchesRdv,
  splitClientName,
} from "@/lib/care/appointment-label";
import type { ExpertSlot } from "@/lib/expert/space-model";

function slot(partial: Partial<ExpertSlot> & { id: string; startsAt: string }): ExpertSlot {
  return {
    endsAt: partial.endsAt ?? partial.startsAt,
    format: "presentiel",
    kind: "rendez_vous",
    location: "Cabinet",
    missionId: null,
    title: null,
    client: null,
    ...partial,
  };
}

describe("appointment labels", () => {
  it("splits a full name into prénom then nom", () => {
    expect(splitClientName("Marie Dupont")).toEqual({ firstName: "Marie", lastName: "Dupont" });
  });

  it("labels the first visit then follow-up", () => {
    expect(appointmentReason({ priorCount: 0 })).toBe("Premier rendez-vous");
    expect(appointmentReason({ priorCount: 1 })).toBe("Consultation de suivi");
    expect(appointmentReason({ serviceName: "Bilan attention", priorCount: 0 })).toBe("Bilan attention");
  });

  it("prints NOM then prénom", () => {
    expect(formatAgendaClientName({ clientFirstName: "Marie", clientLastName: "Dupont", client: null })).toBe("DUPONT Marie");
  });

  it("matches booking ids with prefixes", () => {
    expect(sessionMatchesRdv("book:abc", "abc")).toBe(true);
    expect(sessionMatchesRdv("abc", "care-book:abc")).toBe(true);
  });

  it("enriches successive visits for the same client", () => {
    const [first, second] = enrichAppointmentLabels([
      slot({ id: "1", startsAt: "2026-01-10T09:00:00.000Z", clientId: "c1", client: "Marie Dupont" }),
      slot({ id: "2", startsAt: "2026-02-10T09:00:00.000Z", clientId: "c1", client: "Marie Dupont" }),
    ]);
    expect(first.reason).toBe("Premier rendez-vous");
    expect(second.reason).toBe("Consultation de suivi");
    expect(first.clientLastName).toBe("Dupont");
  });
});
