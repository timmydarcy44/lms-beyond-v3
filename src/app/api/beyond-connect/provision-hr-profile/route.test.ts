import { beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.fn();
const profileMaybeSingle = vi.fn();
const profileUpsert = vi.fn();
const membershipsLimit = vi.fn();
const companiesInsertMaybeSingle = vi.fn();
const companiesByIdMaybeSingle = vi.fn();
const inviteMaybeSingle = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  getServerClient: vi.fn(async () => ({ auth: { getUser } })),
  getServiceRoleClient: vi.fn(() => ({
    from: (table: string) => {
      if (table === "profiles") {
        return {
          select: () => ({
            eq: () => ({ maybeSingle: profileMaybeSingle }),
          }),
          upsert: profileUpsert,
        };
      }
      if (table === "org_memberships") {
        return {
          select: () => ({
            eq: () => ({ limit: membershipsLimit }),
          }),
        };
      }
      if (table === "companies") {
        return {
          insert: () => ({
            select: () => ({ maybeSingle: companiesInsertMaybeSingle }),
          }),
          select: () => ({
            eq: () => ({ maybeSingle: companiesByIdMaybeSingle }),
          }),
        };
      }
      if (table === "pending_invitations") {
        return {
          select: () => ({
            eq: () => ({ maybeSingle: inviteMaybeSingle }),
          }),
        };
      }
      throw new Error(`unexpected table ${table}`);
    },
  })),
}));

describe("POST /api/beyond-connect/provision-hr-profile", () => {
  beforeEach(() => {
    getUser.mockReset();
    profileMaybeSingle.mockReset();
    profileUpsert.mockReset();
    membershipsLimit.mockReset();
    companiesInsertMaybeSingle.mockReset();
    companiesByIdMaybeSingle.mockReset();
    inviteMaybeSingle.mockReset();
    profileMaybeSingle.mockResolvedValue({ data: { company_id: null, entreprise_id: null } });
    membershipsLimit.mockResolvedValue({ data: [] });
    profileUpsert.mockResolvedValue({ error: null });
    companiesInsertMaybeSingle.mockResolvedValue({ data: { id: "new-co" }, error: null });
  });

  it("anonymous → 401", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    const { POST } = await import("./route");
    const res = await POST(new Request("http://x", { method: "POST", body: "{}" }));
    expect(res.status).toBe(401);
    expect(profileUpsert).not.toHaveBeenCalled();
  });

  it("entreprise d'un autre (company_id client) → 403", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1", email: "rh@co.fr" } } });
    const { POST } = await import("./route");
    const res = await POST(
      new Request("http://x", {
        method: "POST",
        body: JSON.stringify({ company_id: "other-co", company_name: "Acme" }),
      }),
    );
    expect(res.status).toBe(403);
    expect(profileUpsert).not.toHaveBeenCalled();
    expect(companiesInsertMaybeSingle).not.toHaveBeenCalled();
  });

  it("déjà rattaché → 403", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1", email: "rh@co.fr" } } });
    profileMaybeSingle.mockResolvedValue({ data: { company_id: "mine", entreprise_id: null } });
    const { POST } = await import("./route");
    const res = await POST(
      new Request("http://x", {
        method: "POST",
        body: JSON.stringify({ company_name: "Acme" }),
      }),
    );
    expect(res.status).toBe(403);
    expect(profileUpsert).not.toHaveBeenCalled();
  });

  it("création légitime → OK", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1", email: "rh@co.fr" } } });
    const { POST } = await import("./route");
    const res = await POST(
      new Request("http://x", {
        method: "POST",
        body: JSON.stringify({
          company_name: "Acme",
          first_name: "A",
          last_name: "B",
        }),
      }),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.company_id).toBe("new-co");
    expect(profileUpsert).toHaveBeenCalledWith(
      expect.objectContaining({ id: "u1", role: "admin_hr", company_id: "new-co", email: "rh@co.fr" }),
      { onConflict: "id" },
    );
  });
});
