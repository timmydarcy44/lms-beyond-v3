import { afterEach, describe, expect, it } from "vitest";
import { isNevoPriceIdAllowed, nevoAllowedPriceIds } from "./nevo-allowed-prices";

describe("nevoAllowedPriceIds", () => {
  const keys = [
    "NEVO_STRIPE_ALLOWED_PRICE_IDS",
    "NEVO_STRIPE_ANNUAL_PRICE_ID",
    "NEVO_STRIPE_MONTHLY_PRICE_ID",
    "NEXT_PUBLIC_STRIPE_ANNUAL_PRICE_ID",
    "NEXT_PUBLIC_STRIPE_MONTHLY_PRICE_ID",
  ] as const;
  const prev: Record<string, string | undefined> = {};

  afterEach(() => {
    for (const key of keys) {
      if (prev[key] === undefined) delete process.env[key];
      else process.env[key] = prev[key];
    }
  });

  it("rejects unknown client priceId", () => {
    for (const key of keys) prev[key] = process.env[key];
    process.env.NEVO_STRIPE_ALLOWED_PRICE_IDS = "price_monthly,price_yearly";
    expect(isNevoPriceIdAllowed("price_attacker")).toBe(false);
    expect(isNevoPriceIdAllowed("price_monthly")).toBe(true);
    expect(nevoAllowedPriceIds().size).toBe(2);
  });
});
