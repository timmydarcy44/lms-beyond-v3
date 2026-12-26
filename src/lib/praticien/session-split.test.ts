import { describe, expect, it } from "vitest";
import { occurrenceDates, splitSessions } from "./session-split";

describe("splitSessions", () => {
  it("découpe 09:45–15:30 en 5 séances de 50 min avec 10 min de pause", () => {
    const start = 9 * 60 + 45;
    const end = 15 * 60 + 30;
    const preview = splitSessions(start, end, 50, 10);
    expect(preview.sessions).toHaveLength(5);
    expect(preview.sessions[0]).toEqual({ startMin: start, endMin: start + 50 });
    expect(preview.sessions[4]).toEqual({ startMin: 13 * 60 + 45, endMin: 14 * 60 + 35 });
    expect(preview.remainderMin).toBe(55);
  });

  it("n’ajoute pas de pause après la dernière séance", () => {
    const preview = splitSessions(9 * 60, 10 * 60, 30, 10);
    expect(preview.sessions).toHaveLength(1);
    expect(preview.sessions[0].endMin).toBe(9 * 60 + 30);
    expect(preview.remainderMin).toBe(30);
  });

  it("signale un créneau trop court", () => {
    const preview = splitSessions(9 * 60, 9 * 60 + 40, 50, 0);
    expect(preview.sessions).toHaveLength(0);
    expect(preview.remainderMin).toBe(40);
  });
});

describe("occurrenceDates", () => {
  it("ne retient que les jours cochés jusqu’à la date de fin", () => {
    const dates = occurrenceDates("2026-12-26", "2027-01-09", [6]);
    expect(dates[0]).toBe("2026-12-26");
    expect(dates.at(-1)).toBe("2027-01-09");
    expect(dates.every((day) => new Date(`${day}T12:00:00`).getDay() === 6)).toBe(true);
  });
});
