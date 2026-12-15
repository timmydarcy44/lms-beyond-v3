import { beforeEach, describe, expect, it, vi } from "vitest";
import { JESSICA_STUDIO_ORG_ID } from "@/lib/jessica-contentin/studio-config";

const getUser = vi.fn();
const membershipMaybe = vi.fn();
const profileMaybe = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  getServerClient: vi.fn(async () => ({
    auth: { getUser },
  })),
  getServiceRoleClientOrFallback: vi.fn(async () => ({
    from: (table: string) => {
      if (table === "org_memberships") {
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                limit: () => ({ maybeSingle: membershipMaybe }),
              }),
            }),
          }),
        };
      }
      return {
        select: () => ({
          eq: () => ({ maybeSingle: profileMaybe }),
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
    membershipMaybe.mockResolvedValue({ data: null });
    profileMaybe.mockResolvedValue({ data: null });
  });

  it("anonymous → 401", async () => {
    const gate = await requireJessicaStudio();
    expect(gate.ok).toBe(false);
    if (!gate.ok) expect(gate.response.status).toBe(401);
  });

  it("other user → 403", async () => {
    getUser.mockResolvedValue({
      data: { user: { id: "other", email: "other@example.com" } },
    });
    const gate = await requireJessicaStudio();
    expect(gate.ok).toBe(false);
    if (!gate.ok) expect(gate.response.status).toBe(403);
  });

  it("Jessica org member → OK", async () => {
    getUser.mockResolvedValue({
      data: { user: { id: "jessica", email: "contentin.cabinet@gmail.com" } },
    });
    membershipMaybe.mockResolvedValue({ data: { org_id: JESSICA_STUDIO_ORG_ID } });
    const gate = await requireJessicaStudio();
    expect(gate.ok).toBe(true);
  });
});
