import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const insert = vi.fn();
const listLineItems = vi.fn();
const constructEvent = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  getServiceRoleClient: () => ({
    from: () => ({ insert, select: () => ({ maybeSingle: vi.fn(), eq: vi.fn(), or: vi.fn() }) }),
    auth: { admin: { listUsers: vi.fn(), createUser: vi.fn(), generateLink: vi.fn() } },
  }),
}));

vi.mock("@/lib/email/resend-client", () => ({
  sendEmail: vi.fn(async () => ({ success: true })),
}));

vi.mock("@/lib/email-templates", () => ({
  getNevoMagicLinkEmail: () => ({ subject: "s", html: "h" }),
}));

vi.mock("@/lib/stripe/nevo-allowed-prices", () => ({
  isNevoPriceIdAllowed: (id: string) => id === "price_ok",
}));

vi.mock("stripe", () => {
  class StripeMock {
    webhooks = { constructEvent };
    checkout = { sessions: { listLineItems } };
  }
  return { default: StripeMock };
});

describe("POST /api/nevo/stripe/webhook", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.NEVO_STRIPE_SECRET_KEY = "sk_test_x";
    process.env.NEVO_STRIPE_WEBHOOK_SECRET = "whsec_test";
    insert.mockResolvedValue({ error: null });
    constructEvent.mockReturnValue({
      id: "evt_1",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_1",
          metadata: { user_id: "u1" },
          customer_email: "a@b.c",
          customer: "cus_1",
        },
      },
    });
    listLineItems.mockResolvedValue({
      data: [{ price: { id: "price_ok" } }],
    });
  });

  it("rejects invalid signature", async () => {
    constructEvent.mockImplementation(() => {
      throw new Error("bad sig");
    });
    const { POST } = await import("./route");
    const req = new NextRequest("http://localhost/api/nevo/stripe/webhook", {
      method: "POST",
      headers: { "stripe-signature": "t" },
      body: "{}",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("skips duplicate event id", async () => {
    insert.mockResolvedValue({ error: { code: "23505", message: "duplicate" } });
    const { POST } = await import("./route");
    const req = new NextRequest("http://localhost/api/nevo/stripe/webhook", {
      method: "POST",
      headers: { "stripe-signature": "t" },
      body: "{}",
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.duplicate).toBe(true);
    expect(listLineItems).not.toHaveBeenCalled();
  });

  it("rejects price outside whitelist", async () => {
    listLineItems.mockResolvedValue({ data: [{ price: { id: "price_bad" } }] });
    const { POST } = await import("./route");
    const req = new NextRequest("http://localhost/api/nevo/stripe/webhook", {
      method: "POST",
      headers: { "stripe-signature": "t" },
      body: "{}",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
