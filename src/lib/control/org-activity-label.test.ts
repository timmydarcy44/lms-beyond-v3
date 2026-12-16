import { describe, expect, it } from "vitest";
import { formatOrgActivityActor, formatOrgActivityLabel } from "./org-activity-label";

describe("formatOrgActivityLabel", () => {
  it("traduit les actions techniques", () => {
    expect(formatOrgActivityLabel("impersonation_write")).toBe("Ouverture de l’espace client (écriture)");
    expect(formatOrgActivityLabel("invite_collaborator", { email: "a@b.fr" })).toBe(
      "Invitation envoyée à a@b.fr",
    );
    expect(formatOrgActivityLabel("assign_course", { title: "Manager", created: 2 })).toBe(
      "Formation assignée : Manager (2 participants)",
    );
  });

  it("garde les phrases déjà en français", () => {
    expect(formatOrgActivityLabel("Analyse du besoin marquée complète")).toBe(
      "Analyse du besoin marquée complète",
    );
  });

  it("ne laisse pas le snake_case anglais", () => {
    expect(formatOrgActivityLabel("unknown_english_action")).toBe("Événement enregistré");
  });
});

describe("formatOrgActivityActor", () => {
  it("distingue Byound et le client", () => {
    expect(formatOrgActivityActor("byound_on_behalf", "Inolya")).toBe("Byound, pour Inolya");
    expect(formatOrgActivityActor("client", "Inolya")).toBe("Le client");
  });
});
