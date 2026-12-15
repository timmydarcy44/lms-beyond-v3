import { describe, expect, it } from "vitest";
import { nevoWebhookTableReady } from "./nevo-webhook-ready";

describe("nevoWebhookTableReady", () => {
  it("missing table → false", async () => {
    const db = {
      from: () => ({
        select: () => ({ limit: async () => ({ error: { message: "Could not find the table 'public.stripe_webhook_events' in the schema cache" } }) }),
      }),
    } as never;
    await expect(nevoWebhookTableReady(db)).resolves.toBe(false);
  });

  it("table present → true", async () => {
    const db = {
      from: () => ({
        select: () => ({ limit: async () => ({ error: null }) }),
      }),
    } as never;
    await expect(nevoWebhookTableReady(db)).resolves.toBe(true);
  });
});
