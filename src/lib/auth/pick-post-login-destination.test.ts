import { describe, expect, it } from "vitest";
import { resolveDestinationFromProfile } from "./post-login-redirect";
import { pickPostLoginDestination, userCanAccessPath } from "./pick-post-login-destination";

describe("resolveDestinationFromProfile", () => {
  it("envoie RH / admin_hr / manager vers l’espace entreprise", () => {
    expect(resolveDestinationFromProfile({ role: "admin_hr", email: "rh@pps.fr" })).toBe(
      "/dashboard/entreprise",
    );
    expect(resolveDestinationFromProfile({ role: "rh", email: "rh@pps.fr" })).toBe("/dashboard/entreprise");
    expect(resolveDestinationFromProfile({ role: "manager", email: "m@pps.fr" })).toBe(
      "/dashboard/entreprise",
    );
    expect(resolveDestinationFromProfile({ role: "entreprise", email: "dir@pps.fr" })).toBe(
      "/dashboard/entreprise",
    );
  });

  it("envoie salarié / collaborateur vers /dashboard/salarie", () => {
    expect(resolveDestinationFromProfile({ role: "salarie", email: "a@pps.fr" })).toBe("/dashboard/salarie");
    expect(resolveDestinationFromProfile({ role: "collaborateur", email: "a@pps.fr" })).toBe(
      "/dashboard/salarie",
    );
    expect(resolveDestinationFromProfile({ role: "employee", email: "a@pps.fr" })).toBe("/dashboard/salarie");
  });

  it("envoie un learner rattaché à une entreprise vers l’espace salarié", () => {
    expect(
      resolveDestinationFromProfile({
        role: "learner",
        role_type: "salarie",
        company_id: "11111111-1111-4111-8111-111111111111",
        email: "a@pps.fr",
      }),
    ).toBe("/dashboard/salarie");
  });

  it("envoie un apprenant sans entreprise vers l’espace apprenant", () => {
    expect(resolveDestinationFromProfile({ role: "apprenant", email: "a@mail.fr" })).toBe(
      "/dashboard/apprenant/profil-comportemental",
    );
    expect(resolveDestinationFromProfile({ role: "particulier", email: "a@mail.fr" })).toBe(
      "/dashboard/apprenant/profil-comportemental",
    );
  });

  it("envoie tuteur, formateur, expert, super admin vers leur espace", () => {
    expect(resolveDestinationFromProfile({ role: "tuteur", email: "t@cfa.fr" })).toBe("/dashboard/tuteur");
    expect(resolveDestinationFromProfile({ role: "formateur", email: "f@byound.fr" })).toBe(
      "/dashboard/formateur",
    );
    expect(resolveDestinationFromProfile({ role: "expert", email: "e@byound.fr" })).toBe("/dashboard/expert");
    expect(resolveDestinationFromProfile({ role: "super_admin", email: "x@byound.fr" })).toBe("/super");
    expect(resolveDestinationFromProfile({ role: "formateur", email: "contentin.cabinet@gmail.com" })).toBe(
      "/dashboard/praticien",
    );
    expect(
      resolveDestinationFromProfile({ role: "admin", email: "jessica.contentin@byound.fr" }, true),
    ).toBe("/dashboard/praticien");
    expect(resolveDestinationFromProfile({ role: "learner", email: "timmydarcy44@gmail.com" }, true)).toBe(
      "/super",
    );
  });
});

describe("pickPostLoginDestination", () => {
  it("ne laisse pas un next apprenant voler un compte RH", () => {
    expect(
      pickPostLoginDestination({
        roleDestination: "/dashboard/entreprise",
        hrefs: ["/dashboard/entreprise"],
        requested: "/dashboard/apprenant",
        lastUsed: "/dashboard/salarie",
      }),
    ).toBe("/dashboard/entreprise");
  });

  it("ne laisse pas un cookie Control envoyer un salarié ailleurs", () => {
    expect(
      pickPostLoginDestination({
        roleDestination: "/dashboard/salarie",
        hrefs: ["/dashboard/salarie", "/dashboard/tuteur"],
        requested: "/dashboard/apprenant",
        lastUsed: "/super",
      }),
    ).toBe("/dashboard/salarie");
  });

  it("honore next seulement sans rôle profil, et seulement si l’espace est autorisé", () => {
    expect(
      pickPostLoginDestination({
        roleDestination: null,
        hrefs: ["/dashboard/tuteur", "/dashboard/salarie"],
        requested: "/dashboard/tuteur",
      }),
    ).toBe("/dashboard/tuteur");
    expect(
      pickPostLoginDestination({
        roleDestination: null,
        hrefs: ["/dashboard/salarie"],
        requested: "/dashboard/entreprise",
      }),
    ).toBe("/dashboard/salarie");
  });

  it("priorise l’espace entreprise si le même compte a aussi l’espace salarié", () => {
    expect(
      pickPostLoginDestination({
        roleDestination: "/dashboard/salarie",
        hrefs: ["/dashboard/salarie", "/dashboard/entreprise"],
        lastUsed: "/dashboard/salarie",
      }),
    ).toBe("/dashboard/entreprise");
  });

  it("refuse un chemin hors des espaces du compte", () => {
    expect(userCanAccessPath(["/dashboard/entreprise"], "/dashboard/salarie")).toBe(false);
    expect(userCanAccessPath(["/dashboard/salarie"], "/dashboard/salarie/tests")).toBe(true);
  });
});
