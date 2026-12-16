import { describe, expect, it } from "vitest";
import {
  formatOrgActivityActor,
  formatOrgActivityLabel,
  presentOrgActivityFeed,
} from "./org-activity-label";

describe("formatOrgActivityLabel", () => {
  it("traduit les actions techniques", () => {
    expect(formatOrgActivityLabel("impersonation_write")).toBe(
      "A ouvert l’espace client pour le modifier",
    );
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
    expect(formatOrgActivityActor("byound_on_behalf", "Inolya")).toBe("Byound");
    expect(formatOrgActivityActor("client", "Inolya")).toBe("Le client (Inolya)");
  });
});

describe("presentOrgActivityFeed", () => {
  it("regroupe une session d’espace client et reste chronologique", () => {
    const feed = presentOrgActivityFeed(
      [
        {
          id: "1",
          actor_type: "byound_on_behalf",
          action: "impersonation_write",
          created_at: "2026-12-16T09:03:00.000Z",
        },
        {
          id: "2",
          actor_type: "byound_on_behalf",
          action: "impersonation_end",
          created_at: "2026-12-16T09:06:00.000Z",
        },
        {
          id: "3",
          actor_type: "byound_on_behalf",
          action: "send_password_invite",
          payload: { email: "stephanie.postel@inolya.fr" },
          created_at: "2026-12-16T08:38:00.000Z",
        },
      ],
      "INOLYA",
    );
    expect(feed.map((row) => row.label)).toEqual([
      "A travaillé dans l’espace client (modifications possibles)",
      "Lien de mot de passe envoyé à stephanie.postel@inolya.fr",
    ]);
    expect(feed[0]?.actorLabel).toBe("Byound");
  });
});
