import { describe, expect, it } from "vitest";
import { GET, POST } from "./route";

describe("kill-switch POST /api/admin/set-password", () => {
  it("anonymous → 404 without reading a body", async () => {
    const res = await POST();
    expect(res.status).toBe(404);
  });

  it("GET → 404", async () => {
    const res = await GET();
    expect(res.status).toBe(404);
  });
});
