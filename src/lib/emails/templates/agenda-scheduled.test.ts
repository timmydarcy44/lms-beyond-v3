import { describe, expect, it } from "vitest";
import { formatAgendaLocation } from "@/lib/control/agenda/labels";
import { getAgendaScheduledEmail } from "./agenda-scheduled";

describe("lieu du rendez-vous", () => {
  it("assemble type, libellé et visio", () => {
    expect(
      formatAgendaLocation({
        locationType: "visio",
        locationLabel: "Stade Malherbe",
        visioUrl: "https://meet.example.com/x",
      }),
    ).toBe("Visio · Stade Malherbe · https://meet.example.com/x");
    expect(formatAgendaLocation({})).toBe("À préciser");
  });
});

describe("mail rendez-vous programmé", () => {
  it("annonce le créneau avec les infos utiles", () => {
    const mail = getAgendaScheduledEmail({
      kind: "programmed",
      firstName: "Jérôme",
      title: "Point Nutriset",
      whenLabel: "ven. 4 déc. · 10:00 – 10:30",
      locationLabel: "Visio · Stade Malherbe",
      organizationName: "Nutriset",
      contactName: "Brice Vermes",
      participantsLabel: "Jérôme, Timmy",
      visioUrl: "https://meet.example.com/x",
    });
    expect(mail.subject).toBe("Rendez-vous programmé — Point Nutriset");
    expect(mail.html).toContain("Rendez-vous programmé");
    expect(mail.html).toContain("Nutriset");
    expect(mail.html).toContain("Brice Vermes");
    expect(mail.html).toContain("ven. 4 déc.");
    expect(mail.html).toContain("Rejoindre la visio");
    expect(mail.html).toContain("logo-byound");
  });

  it("compose la relance de la veille", () => {
    const mail = getAgendaScheduledEmail({
      kind: "reminder",
      firstName: "Jessica",
      title: "Point Nutriset",
      whenLabel: "ven. 4 déc. · 10:00 – 10:30",
      locationLabel: "Sur place",
    });
    expect(mail.subject).toContain("Rappel demain");
    expect(mail.html).toContain("rendez-vous demain");
    expect(mail.html).not.toContain("https://meet");
  });
});
