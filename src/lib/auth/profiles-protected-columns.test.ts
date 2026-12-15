import { describe, expect, it } from "vitest";
import { stripProtectedProfileFields } from "./profiles-protected-columns";

describe("stripProtectedProfileFields", () => {
  it("keeps bio/name and drops role/school", () => {
    const out = stripProtectedProfileFields({
      full_name: "Ada",
      bio: "ok",
      role: "admin",
      school_id: "org",
      company_id: "org",
    });
    expect(out).toEqual({ full_name: "Ada", bio: "ok" });
  });
});
