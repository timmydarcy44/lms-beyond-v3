import { describe, expect, it } from "vitest";
import { isByoundLmsFormation, isByoundLmsModule } from "@/lib/courses/byound-lms-kind";

describe("byound LMS kind", () => {
  it("treats unmarked Byound courses as formations", () => {
    const snap = { general: { publisher: "byound" } };
    expect(isByoundLmsFormation(snap)).toBe(true);
    expect(isByoundLmsModule(snap)).toBe(false);
  });

  it("isolates tagged modules from the formation list", () => {
    const snap = { general: { publisher: "byound", content_kind: "module" } };
    expect(isByoundLmsFormation(snap)).toBe(false);
    expect(isByoundLmsModule(snap)).toBe(true);
  });
});
