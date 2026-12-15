import { describe, expect, it, afterEach } from "vitest";
import { requireCronSecret } from "./require-cron";

describe("requireCronSecret", () => {
  const prev = process.env.CRON_SECRET;
  afterEach(() => {
    if (prev === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = prev;
  });

  it("anon / empty secret → 401", () => {
    delete process.env.CRON_SECRET;
    const res = requireCronSecret(new Request("http://x"));
    expect(res?.status).toBe(401);
  });

  it("wrong bearer → 401", () => {
    process.env.CRON_SECRET = "s3cret";
    const res = requireCronSecret(
      new Request("http://x", { headers: { authorization: "Bearer no" } }),
    );
    expect(res?.status).toBe(401);
  });

  it("good bearer → null", () => {
    process.env.CRON_SECRET = "s3cret";
    const res = requireCronSecret(
      new Request("http://x", { headers: { authorization: "Bearer s3cret" } }),
    );
    expect(res).toBeNull();
  });
});
