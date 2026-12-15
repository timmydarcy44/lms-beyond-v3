import { beforeEach, describe, expect, it, vi } from "vitest";
import { existsSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { UserRole } from "@/lib/auth/user-role";

const { getUser, maybeSingle, rpc, tableClient } = vi.hoisted(() => {
  const getUser = vi.fn();
  const maybeSingle = vi.fn();
  const rpc = vi.fn();
  function tableClient() {
    return {
      from: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({ maybeSingle }),
            maybeSingle,
            single: maybeSingle,
          }),
          in: async () => ({ data: [] }),
          limit: async () => ({ error: null, data: [] }),
        }),
        update: () => ({
          eq: () => ({
            select: () => ({
              single: maybeSingle,
            }),
          }),
        }),
      }),
    };
  }
  return { getUser, maybeSingle, rpc, tableClient };
});

vi.mock("@/lib/supabase/server", () => ({
  getServerClient: vi.fn(async () => ({
    auth: { getUser },
    rpc,
    ...tableClient(),
  })),
  getServiceRoleClientOrFallback: vi.fn(async () => tableClient()),
  getServiceRoleClient: vi.fn(() => null),
}));

vi.mock("@/lib/auth/super-admin", () => ({
  isSuperAdmin: vi.fn(async () => false),
}));

import { requireRole } from "@/lib/auth/require-role";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import { POST as nevoCheckout } from "@/app/api/nevo/checkout/route";
import { POST as nevoStripeCheckout } from "@/app/api/nevo/stripe/checkout/route";
import { PATCH as patchTest } from "@/app/api/tests/[id]/route";
import { POST as createCheckout } from "@/app/api/stripe/create-checkout-session/route";

describe("kill-switch P0", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    maybeSingle.mockResolvedValue({ data: null });
    rpc.mockResolvedValue({ data: false });
  });

  it("x-user-id / x-user-role never identify anyone", async () => {
    const req = new Request("http://localhost", {
      headers: { "x-user-id": "attacker", "x-user-role": "SUPER_ADMIN" },
    });
    const auth = await requireRole(req, [UserRole.SUPER_ADMIN]);
    expect(auth.ok).toBe(false);
    if (!auth.ok) expect(auth.response.status).toBe(401);
  });

  it("/api/test/* routes are gone", () => {
    const root = path.resolve(__dirname, "../../app/api/test");
    expect(existsSync(root)).toBe(false);
  });

  it("requireSuperAdmin anonymous → 401", async () => {
    const gate = await requireSuperAdmin();
    expect(gate.ok).toBe(false);
    if (!gate.ok) expect(gate.response.status).toBe(401);
  });

  it("requireSuperAdmin without role → 403", async () => {
    getUser.mockResolvedValue({
      data: { user: { id: "u1", email: "a@b.c" } },
      error: null,
    });
    const gate = await requireSuperAdmin();
    expect(gate.ok).toBe(false);
    if (!gate.ok) expect(gate.response.status).toBe(403);
  });

  it("requireSuperAdmin with super_admins row → OK", async () => {
    getUser.mockResolvedValue({
      data: { user: { id: "u1", email: "a@b.c" } },
      error: null,
    });
    maybeSingle.mockResolvedValue({ data: { user_id: "u1" } });
    const gate = await requireSuperAdmin();
    expect(gate.ok).toBe(true);
  });

  it("requireRole anonymous → 401 even with spoofed headers", async () => {
    const req = new Request("http://localhost", {
      headers: { "x-user-id": "u1", "x-user-role": "SUPER_ADMIN" },
    });
    const auth = await requireRole(req, [UserRole.SUPER_ADMIN]);
    expect(auth.ok).toBe(false);
    if (!auth.ok) expect(auth.response.status).toBe(401);
  });

  it("requireRole x-org-id of another org → 403", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "u1", email: "a@b.c" } }, error: null });
    const req = new Request("http://localhost", { headers: { "x-org-id": "org-other" } });
    const auth = await requireRole(req, [UserRole.EARNER]);
    expect(auth.ok).toBe(false);
    if (!auth.ok) expect(auth.response.status).toBe(403);
  });

  it("requireRole wrong role → 403", async () => {
    getUser.mockResolvedValue({
      data: { user: { id: "u1", email: "a@b.c" } },
      error: null,
    });
    maybeSingle.mockResolvedValue({ data: { role: "EARNER" } });
    const auth = await requireRole(new Request("http://localhost"), [UserRole.SUPER_ADMIN]);
    expect(auth.ok).toBe(false);
    if (!auth.ok) expect(auth.response.status).toBe(403);
  });

  it("Nevo checkout rejects unknown priceId", async () => {
    const req = new NextRequest("http://localhost/api/nevo/checkout", {
      method: "POST",
      body: JSON.stringify({ priceId: "price_attacker" }),
    });
    const a = await nevoCheckout(req);
    const b = await nevoStripeCheckout(req);
    expect(a.status).toBe(400);
    expect(b.status).toBe(400);
  });

  it("Stripe checkout anonymous → 401", async () => {
    const req = new NextRequest("http://localhost/api/stripe/create-checkout-session", {
      method: "POST",
      body: JSON.stringify({ itemId: "item-1", quantity: 1 }),
    });
    const res = await createCheckout(req);
    expect(res.status).toBe(401);
  });

  it("Stripe checkout rejects client-sent price and missing catalog", async () => {
    getUser.mockResolvedValue({
      data: { user: { id: "buyer", email: "b@b.c" } },
      error: null,
    });
    maybeSingle.mockResolvedValue({ data: null });
    const req = new NextRequest("http://localhost/api/stripe/create-checkout-session", {
      method: "POST",
      body: JSON.stringify({ itemId: "item-1", quantity: 1, price: 0.01 }),
    });
    const res = await createCheckout(req);
    expect(res.status).toBe(400);
  });

  it("PATCH /api/tests/[id] anonymous → 401", async () => {
    const req = new NextRequest("http://localhost/api/tests/t1", {
      method: "PATCH",
      body: JSON.stringify({ title: "x", user_id: "other", score: 100 }),
    });
    const res = await patchTest(req, { params: Promise.resolve({ id: "t1" }) });
    expect(res.status).toBe(401);
  });

  it("PATCH /api/tests/[id] wrong user → 403", async () => {
    getUser.mockResolvedValue({
      data: { user: { id: "intruder", email: "i@i.i" } },
      error: null,
    });
    maybeSingle.mockResolvedValue({ data: { id: "t1", created_by: "owner-1" } });
    const req = new NextRequest("http://localhost/api/tests/t1", {
      method: "PATCH",
      body: JSON.stringify({ title: "hack", user_id: "intruder", score: 99 }),
    });
    const res = await patchTest(req, { params: Promise.resolve({ id: "t1" }) });
    expect(res.status).toBe(403);
  });
});
