import { describe, expect, it } from "vitest";
import { buildCrmSetPasswordUrl, crmUserDashboardPath } from "@/lib/crm/send-crm-user-password-invite";
import { spacesFromRoleKeys } from "@/lib/auth/dashboard-routing";

describe("lien mdp compte client B2B", () => {
  it("envoie un admin RH vers le dashboard entreprise, pas l’école", () => {
    expect(crmUserDashboardPath("admin")).toBe("/dashboard/entreprise");
    expect(crmUserDashboardPath("admin_hr")).toBe("/dashboard/entreprise");
    expect(
      buildCrmSetPasswordUrl("https://www.byound.fr", "admin", {
        nextPath: "/dashboard/entreprise",
        flow: "entreprise",
      }),
    ).toBe("https://www.byound.fr/auth/set-password?next=%2Fdashboard%2Fentreprise&flow=entreprise");
  });

  it("ne propose pas l’espace école à un admin d’entreprise", () => {
    const spaces = spacesFromRoleKeys(["admin", "admin_hr"], {
      id: "u1",
      role: "admin",
      role_type: "admin_hr",
      company_id: "org-1",
    });
    expect(spaces.map((s) => s.href)).toEqual(["/dashboard/entreprise"]);
  });
});
