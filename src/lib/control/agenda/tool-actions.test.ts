import { describe, expect, it } from "vitest";
import { AGENDA_COLORS } from "./types";
import { encodeToolActionId, mergeAgendaActions, parseToolActionId, presentToolAction } from "./tool-actions";
import type { AgendaAction, AgendaMember } from "./types";
import type { StaffDatedAction } from "@/lib/control/staff-action-reminders";

const timmy: AgendaMember = {
  id: "timmy-id",
  firstName: "Timmy",
  fullName: "Timmy",
  email: "timmydarcy44@gmail.com",
  initials: "TD",
  color: AGENDA_COLORS.timmy,
};

const jerome: AgendaMember = {
  id: "jerome-id",
  firstName: "Jérôme",
  fullName: "Jérôme Picot",
  email: "jerome.picot@byound.fr",
  initials: "JP",
  color: AGENDA_COLORS.jerome,
};

function sample(over: Partial<StaffDatedAction> = {}): StaffDatedAction {
  return {
    source: "org",
    sourceId: "11111111-1111-4111-8111-111111111111",
    title: "Relancer le devis",
    company: "Test Org",
    contact: "",
    dueDate: "2026-12-04",
    ownerEmail: "timmydarcy44@gmail.com",
    href: "/super/organisations/22222222-2222-4222-8222-222222222222",
    phone: "",
    email: "",
    linkedin: "",
    channelHint: "Relancer le devis",
    ...over,
  };
}

describe("actions outil → agenda", () => {
  it("n’attache qu’aux membres de l’équipe", () => {
    expect(presentToolAction(sample({ ownerEmail: "inconnu@example.com" }), [timmy, jerome])).toBeNull();
    const shown = presentToolAction(sample(), [timmy, jerome]);
    expect(shown?.assigneeIds).toEqual(["timmy-id"]);
    expect(shown?.channelLabel).toBe("Compte client");
    expect(shown?.href).toContain("/super/organisations/");
    expect(parseToolActionId(shown!.id)).toEqual({
      source: "org",
      sourceId: "11111111-1111-4111-8111-111111111111",
    });
  });

  it("reconnaît Jérôme via l’adresse canonique", () => {
    const shown = presentToolAction(sample({ ownerEmail: "jerome.picot@edgebs.fr" }), [timmy, jerome]);
    expect(shown?.assigneeIds).toEqual(["jerome-id"]);
  });

  it("évite un doublon déjà créé dans l’agenda", () => {
    const native: AgendaAction[] = [
      {
        id: "a1",
        title: "Relancer le devis",
        withLabel: "Test Org",
        organizationId: null,
        organizationName: "Test Org",
        channelLabel: "",
        dueDate: "2026-12-04",
        status: "a_faire",
        sourceEventId: null,
        sourceEventTitle: "",
        assigneeIds: ["timmy-id"],
        createdBy: "timmy-id",
        doneAt: null,
        alert: true,
      },
    ];
    const tool = presentToolAction(sample(), [timmy, jerome]);
    expect(mergeAgendaActions(native, tool ? [tool] : [])).toHaveLength(1);
  });

  it("encode et parse l’identifiant outil", () => {
    const id = encodeToolActionId("pipeline_journal", "abc-123");
    expect(parseToolActionId(id)).toEqual({ source: "pipeline_journal", sourceId: "abc-123" });
    expect(parseToolActionId("uuid-classique")).toBeNull();
  });
});
