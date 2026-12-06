import { describe, expect, it } from "vitest";
import { AGENDA_COLORS } from "./types";
import {
  defaultAgendaColor,
  eventTint,
  eventVisibleOnMembers,
  memberFromProfile,
  memberIdForExternalFeed,
} from "./members";

describe("couleurs agenda", () => {
  it("fixe Jérôme, Jessica et Timmy", () => {
    expect(defaultAgendaColor("jerome.picot@byound.fr")).toBe(AGENDA_COLORS.jerome);
    expect(defaultAgendaColor("jessica.contentin@byound.fr")).toBe(AGENDA_COLORS.jessica);
    expect(defaultAgendaColor("timmydarcy44@gmail.com")).toBe(AGENDA_COLORS.timmy);
  });

  it("ignore une couleur profil contradictoire pour l’équipe", () => {
    const jerome = memberFromProfile({
      id: "j",
      email: "jerome.picot@byound.fr",
      first_name: "Jérôme",
      agenda_color: "#ffffff",
    });
    expect(jerome.color).toBe(AGENDA_COLORS.jerome);
  });

  it("prend le bleu équipe dès que deux personnes sont dessus", () => {
    const members = [
      memberFromProfile({ id: "j", email: "jerome.picot@byound.fr", first_name: "Jérôme" }),
      memberFromProfile({ id: "t", email: "timmydarcy44@gmail.com", first_name: "Timmy" }),
    ];
    expect(eventTint({ participantIds: ["t"], createdBy: "t" }, members)).toBe(AGENDA_COLORS.timmy);
    expect(eventTint({ participantIds: ["j", "t"], createdBy: "j" }, members)).toBe(AGENDA_COLORS.team);
    expect(
      eventTint({ participantIds: ["t"], createdBy: "t", title: "Hors Byound" }, members),
    ).toBe(AGENDA_COLORS.timmy);
  });

  it("rattache un flux libellé Jessica à Jessica même s’il est branché sur Timmy", () => {
    const members = [
      memberFromProfile({ id: "t", email: "timmydarcy44@gmail.com", first_name: "Timmy" }),
      memberFromProfile({ id: "j", email: "contentin.cabinet@gmail.com", first_name: "Jessica" }),
    ];
    expect(memberIdForExternalFeed({ userId: "t", label: "Jessica" }, members)).toBe("j");
    expect(memberIdForExternalFeed({ userId: "jerome", label: "Alternancia" }, members)).toBe("jerome");
  });

  it("masque les plages Hors Byound de Jessica si elle est décochée", () => {
    const jessicaBusy = {
      participantIds: ["jessica"],
      createdBy: "jessica",
      title: "Hors Byound",
      isExternal: true,
    };
    expect(eventVisibleOnMembers(jessicaBusy, ["timmy", "jessica"])).toBe(true);
    expect(eventVisibleOnMembers(jessicaBusy, ["timmy"])).toBe(false);
    expect(eventVisibleOnMembers({ participantIds: ["timmy", "jessica"], createdBy: "timmy" }, ["timmy"])).toBe(true);
  });
});
