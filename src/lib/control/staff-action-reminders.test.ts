import { describe, expect, it } from "vitest";
import { JEROME_PICOT_EMAIL } from "@/lib/auth/jerome-picot";
import {
  addCalendarDaysKey,
  canonicalStaffOwnerEmail,
  classifyStaffActionWave,
  staffOwnerMatches,
} from "./staff-action-reminders";

describe("classifyStaffActionWave", () => {
  it("rappelle le jour même et la veille, jamais une autre date", () => {
    expect(classifyStaffActionWave("2026-12-03", "2026-12-03")).toBe("day");
    expect(classifyStaffActionWave("2026-12-04", "2026-12-03")).toBe("eve");
    expect(classifyStaffActionWave("2026-12-05", "2026-12-03")).toBeNull();
    expect(classifyStaffActionWave("2026-12-02", "2026-12-03")).toBeNull();
    expect(classifyStaffActionWave("", "2026-12-03")).toBeNull();
  });

  it("passe le mois sans inventer de date", () => {
    expect(addCalendarDaysKey("2026-11-30", 1)).toBe("2026-12-01");
    expect(classifyStaffActionWave("2026-12-01", "2026-11-30")).toBe("eve");
  });
});

describe("canonicalStaffOwnerEmail", () => {
  it("aligne Jérôme sur l’adresse Byound", () => {
    expect(canonicalStaffOwnerEmail("jerome.picot@edgebs.fr")).toBe(JEROME_PICOT_EMAIL.toLowerCase());
    expect(staffOwnerMatches("jerome.picot@byound.fr", "jerome.picot@edgebs.fr")).toBe(true);
    expect(staffOwnerMatches("timmydarcy44@gmail.com", "jerome.picot@byound.fr")).toBe(false);
  });
});
