import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  catalogAccessRowVisibleToSession,
  catalogItemRowVisibleToSession,
} from "./catalog-rls-intent";

const sql = readFileSync(
  path.resolve(__dirname, "../../../supabase/migrations/20261215162000_catalog_rls.sql"),
  "utf8",
);

describe("catalog RLS migration file", () => {
  it("is transactional, enables RLS, drops via pg_policies", () => {
    expect(sql).toMatch(/^begin;/m);
    expect(sql).toMatch(/^commit;/m);
    expect(sql).toContain("alter table public.catalog_items enable row level security");
    expect(sql).toContain("alter table public.catalog_access enable row level security");
    expect(sql).toContain("from pg_policies");
    expect(sql).toContain("drop policy if exists");
    expect(sql).toContain("is_member_of_org");
    expect(sql).toContain("catalog_items_public_active_read");
    expect(sql).toContain("catalog_items_active_or_granted_read");
  });
});

describe("catalog_access org grant", () => {
  const salarie = { userId: "u-salarie", orgIds: ["org-1"] };

  it("salarié keeps org-level row (user_id null)", () => {
    expect(
      catalogAccessRowVisibleToSession(
        { user_id: null, organization_id: "org-1", access_status: "purchased" },
        salarie,
      ),
    ).toBe(true);
  });

  it("wrong org does not keep access", () => {
    expect(
      catalogAccessRowVisibleToSession(
        { user_id: null, organization_id: "org-other", access_status: "purchased" },
        salarie,
      ),
    ).toBe(false);
  });
});

describe("catalog_items purchased but inactive", () => {
  it("buyer still reads is_active=false item", () => {
    expect(
      catalogItemRowVisibleToSession(
        { is_active: false },
        [{ user_id: "u1", organization_id: null, access_status: "purchased" }],
        { userId: "u1", orgIds: [] },
      ),
    ).toBe(true);
  });

  it("anon cannot read inactive item", () => {
    expect(
      catalogItemRowVisibleToSession({ is_active: false }, [], { userId: null, orgIds: [] }),
    ).toBe(false);
  });
});
