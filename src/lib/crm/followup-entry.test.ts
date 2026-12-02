import { describe, expect, it } from "vitest";
import { isRemindableFollowup, resolveFollowupEntry } from "./followup-entry";

describe("resolveFollowupEntry", () => {
  it("traite une note comme un pense-bête, sans date ni rappel", () => {
    expect(resolveFollowupEntry({ entryKind: "note", dueDate: "2026-12-10" })).toEqual({
      ok: true,
      entryKind: "note",
      dueDate: null,
    });
    expect(resolveFollowupEntry({ actionType: "note", dueDate: "2026-12-10" })).toEqual({
      ok: true,
      entryKind: "note",
      dueDate: null,
    });
  });

  it("exige une date pour une action à planifier", () => {
    expect(resolveFollowupEntry({ schedule: true }).ok).toBe(false);
    expect(resolveFollowupEntry({ entryKind: "action", dueDate: "2026-12-10" })).toEqual({
      ok: true,
      entryKind: "action",
      dueDate: "2026-12-10",
    });
  });

  it("laisse un journal d’appel sans date (pas de rappel)", () => {
    expect(resolveFollowupEntry({ actionType: "call_success" })).toEqual({
      ok: true,
      entryKind: "action",
      dueDate: null,
    });
  });
});

describe("isRemindableFollowup", () => {
  it("rappelle seulement une action ouverte avec date", () => {
    expect(isRemindableFollowup({ entryKind: "note", dueDate: "2026-12-10" })).toBe(false);
    expect(isRemindableFollowup({ entryKind: "action", dueDate: null })).toBe(false);
    expect(isRemindableFollowup({ entryKind: "action", dueDate: "2026-12-10", doneAt: "x" })).toBe(false);
    expect(isRemindableFollowup({ entryKind: "action", dueDate: "2026-12-10" })).toBe(true);
  });
});
