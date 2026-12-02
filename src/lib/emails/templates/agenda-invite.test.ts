import { describe, expect, it } from "vitest";
import { getAgendaInviteAcceptedEmail, getAgendaInviteEmail } from "./agenda-invite";
import { buildInviteIcs } from "@/lib/control/agenda/invite-ics";

describe("invitation agenda", () => {
  it("compose un mail Revolut avec bouton d’acceptation", () => {
    const mail = getAgendaInviteEmail({
      guestFirstName: "Marie",
      hostName: "Timmy",
      title: "Point formation",
      whenLabel: "ven. 4 déc. · 10:00 – 10:30",
      locationLabel: "Visio",
      message: "On fait le point sur le devis.",
      acceptUrl: "https://www.byound.fr/r/agenda/preview",
    });
    expect(mail.subject).toContain("Timmy");
    expect(mail.html).toContain("Accepter l’invitation");
    expect(mail.html).toContain("On fait le point sur le devis.");
    expect(mail.html).toContain("logo-byound");
    expect(mail.html).not.toContain("Marie@");
  });

  it("prévient l’organisateur après acceptation", () => {
    const mail = getAgendaInviteAcceptedEmail({
      hostFirstName: "Timmy",
      guestName: "Marie Dupont",
      title: "Point formation",
      whenLabel: "ven. 4 déc. · 10:00 – 10:30",
    });
    expect(mail.subject).toContain("a accepté");
    expect(mail.html).toContain("Marie Dupont");
  });

  it("génère un iCal METHOD:REQUEST", () => {
    const ics = buildInviteIcs({
      eventId: "evt-1",
      title: "Point formation",
      startsAt: "2026-12-04T09:00:00.000Z",
      endsAt: "2026-12-04T09:30:00.000Z",
      location: "Visio",
      organizerName: "Timmy",
      organizerEmail: "timmydarcy44@gmail.com",
      guestName: "Marie",
      guestEmail: "marie@example.com",
      method: "REQUEST",
    });
    expect(ics).toContain("METHOD:REQUEST");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("mailto:marie@example.com");
  });
});
