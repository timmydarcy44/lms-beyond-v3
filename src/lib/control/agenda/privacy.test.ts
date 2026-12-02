import { describe, expect, it } from "vitest";
import { eventDisplayTitle, presentAgendaEvent, sanitizeCarePrivateWrite } from "./privacy";
import { layoutOverlaps } from "./layout";

const care = {
  id: "e1",
  title: "Séance confidentielle",
  type: "care_prive",
  starts_at: "2026-12-02T09:00:00.000Z",
  ends_at: "2026-12-02T10:00:00.000Z",
  location_label: "Cabinet",
  contact_name: "Patient",
  notes: "ne pas divulguer",
  objective: "suivi",
  created_by: "jessica",
  participantIds: ["jessica"],
};

describe("presentAgendaEvent care_prive", () => {
  it("laisse le détail à la créatrice", () => {
    const shown = presentAgendaEvent(care, "jessica");
    expect(shown.title).toBe("Séance confidentielle");
    expect(shown.notes).toBe("ne pas divulguer");
    expect(shown.contactName).toBe("Patient");
    expect(shown.isPrivateMasked).toBe(false);
  });

  it("masque titre, notes, contact et lieu aux autres", () => {
    const shown = presentAgendaEvent(care, "timmy");
    expect(shown.title).toBe("Créneau privé");
    expect(shown.notes).toBe("");
    expect(shown.contactName).toBe("");
    expect(shown.locationLabel).toBe("");
    expect(shown.objective).toBe("");
    expect(shown.isPrivateMasked).toBe(true);
    expect(eventDisplayTitle(shown)).toBe("Byound Care · Créneau privé");
  });
});

describe("sanitizeCarePrivateWrite", () => {
  it("n’enregistre pas de détail Care", () => {
    const written = sanitizeCarePrivateWrite(
      { title: "secret", notes: "x", contact_name: "y", location_label: "z", organization_id: "org" },
      "care_prive",
    );
    expect(written.title).toBe("Créneau privé");
    expect(written.notes).toBeNull();
    expect(written.contact_name).toBeNull();
    expect(written.location_label).toBeNull();
    expect(written.organization_id).toBeNull();
  });
});

describe("layoutOverlaps", () => {
  it("place deux créneaux qui se chevauchent en colonnes", () => {
    const laid = layoutOverlaps([
      { id: "a", startMin: 9 * 60, endMin: 10 * 60 },
      { id: "b", startMin: 9 * 60 + 30, endMin: 10 * 60 + 30 },
    ]);
    expect(laid.every((item) => item.colCount === 2)).toBe(true);
    expect(new Set(laid.map((item) => item.col)).size).toBe(2);
  });
});
