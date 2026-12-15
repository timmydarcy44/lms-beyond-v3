import { describe, expect, it } from "vitest";
import { userMayAccessTest } from "./can-access-test";

function dbWith(rows: Record<string, unknown>) {
  return {
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          eq: () => ({ maybeSingle: async () => ({ data: rows[`${table}:eq2`] ?? null }) }),
          maybeSingle: async () => ({ data: rows[table] ?? null }),
          in: () => ({
            limit: async () => ({ data: rows[`${table}:in`] ?? [] }),
          }),
          limit: async () => ({ data: rows[`${table}:list`] ?? [] }),
        }),
        in: () => ({ limit: async () => ({ data: rows[`${table}:in`] ?? [] }) }),
      }),
    }),
  } as never;
}

describe("userMayAccessTest", () => {
  it("author is allowed", async () => {
    const ok = await userMayAccessTest(dbWith({}), "u1", { created_by: "u1" });
    expect(ok).toBe(true);
  });

  it("wrong user without membership → false", async () => {
    const ok = await userMayAccessTest(dbWith({}), "u2", { created_by: "u1", org_id: "o1", id: "t1" });
    expect(ok).toBe(false);
  });

  it("org catalog_access grant → allowed", async () => {
    const ok = await userMayAccessTest(
      dbWith({
        "org_memberships:list": [{ org_id: "org-1" }],
        "catalog_access:in": [{ id: "a1" }],
      }),
      "u-salarie",
      { created_by: "other", catalog_item_id: "item-1" },
    );
    expect(ok).toBe(true);
  });
});
