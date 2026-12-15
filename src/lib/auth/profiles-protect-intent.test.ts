import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  path.resolve(__dirname, "../../../supabase/migrations/20261215161000_protect_profiles.sql"),
  "utf8",
);

describe("protect_profiles migration", () => {
  it("freezes rights columns and blocks untrusted membership writes", () => {
    expect(sql).toContain("is_trusted_writer");
    expect(sql).toContain("NEW.role := 'learner'");
    expect(sql).toContain("NEW.school_id := null");
    expect(sql).toContain("NEW.company_id := null");
    expect(sql).toContain("membership_server_only");
    expect(sql).toContain("before insert or update on public.org_memberships");
  });
});
