import { beforeEach, describe, expect, it, vi } from "vitest";

const maybeSingle = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  getServiceRoleClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({ maybeSingle }),
          maybeSingle,
        }),
      }),
    }),
  }),
}));

describe("requireRequestedOrgId", () => {
  beforeEach(() => {
    maybeSingle.mockReset();
  });

  it("anon missing header → 400", async () => {
    const { requireRequestedOrgId } = await import("./require-org-header");
    const r = await requireRequestedOrgId(new Request("http://x"), "u1");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.response.status).toBe(400);
  });

  it("wrong user → 403", async () => {
    maybeSingle.mockResolvedValueOnce({ data: null });
    const { requireRequestedOrgId } = await import("./require-org-header");
    const r = await requireRequestedOrgId(
      new Request("http://x", { headers: { "x-org-id": "org-1" } }),
      "u1",
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.response.status).toBe(403);
  });

  it("member → ok", async () => {
    maybeSingle.mockResolvedValueOnce({ data: { org_id: "org-1", role: "admin" } });
    const { requireRequestedOrgId } = await import("./require-org-header");
    const r = await requireRequestedOrgId(
      new Request("http://x", { headers: { "x-org-id": "org-1" } }),
      "u1",
    );
    expect(r).toEqual({ ok: true, orgId: "org-1" });
  });
});
