import { describe, expect, it } from "vitest";
import { firstNameForObjectif, getAgendaDailyObjectifEmail } from "./agenda-daily-objectif";

describe("getAgendaDailyObjectifEmail", () => {
  it("ne compose rien sans mission", () => {
    expect(getAgendaDailyObjectifEmail({ firstName: "Timmy", items: [] })).toBeNull();
  });

  it("met le prénom et les missions du jour", () => {
    const mail = getAgendaDailyObjectifEmail({
      firstName: "Timmy",
      items: [
        { title: "Relancer Inolya", withLabel: "Inolya" },
        { title: "Envoyer le devis Nutriset" },
      ],
    });
    expect(mail?.subject).toContain("Timmy, votre objectif aujourd'hui c'est :");
    expect(mail?.subject).toContain("Relancer Inolya");
    expect(mail?.html).toContain("Relancer Inolya");
    expect(mail?.html).toContain("Envoyer le devis Nutriset");
    expect(mail?.html).toContain("Inolya");
    expect(mail?.html).toContain("/super/agenda");
  });
});

describe("firstNameForObjectif", () => {
  it("prend le prénom du profil", () => {
    expect(firstNameForObjectif({ firstName: "Jérôme", email: "jerome.picot@byound.fr" })).toBe("Jérôme");
    expect(firstNameForObjectif({ fullName: "Timmy Darcy", email: "x@y.fr" })).toBe("Timmy");
  });
});
