import { beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.fn();
const maybeSingle = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  getServerClient: vi.fn(async () => ({
    auth: { getUser },
  })),
  getServiceRoleClientOrFallback: vi.fn(async () => ({
    from: (table: string) => {
      if (table !== "jessica_studio_staff") {
        throw new Error(`unexpected table ${table}`);
      }
      return {
        select: () => ({
          eq: () => ({
            eq: () => ({ maybeSingle }),
          }),
        }),
      };
    },
  })),
}));

import { requireJessicaStudio } from "@/lib/auth/require-jessica-studio";

describe("requireJessicaStudio", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUser.mockResolvedValue({ data: { user: null } });
    maybeSingle.mockResolvedValue({ data: null, error: null });
  });

  it("anonymous → 401", async () => {
    const gate = await requireJessicaStudio();
    expect(gate.ok).toBe(false);
    if (!gate.ok) expect(gate.response.status).toBe(401);
  });

  it("learner / org member without staff row → 403", async () => {
    getUser.mockResolvedValue({
      data: { user: { id: "learner-1", email: "eleve@example.com" } },
    });
    const gate = await requireJessicaStudio();
    expect(gate.ok).toBe(false);
    if (!gate.ok) expect(gate.response.status).toBe(403);
  });

  it("staff row → OK", async () => {
    getUser.mockResolvedValue({
      data: { user: { id: "fcdc770d-4474-43ae-97d6-e70ef7e58779", email: "contentin.cabinet@gmail.com" } },
    });
    maybeSingle.mockResolvedValue({
      data: { user_id: "fcdc770d-4474-43ae-97d6-e70ef7e58779" },
      error: null,
    });
    const gate = await requireJessicaStudio();
    expect(gate.ok).toBe(true);
  });
});
