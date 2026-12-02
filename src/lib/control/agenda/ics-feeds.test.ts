import { describe, expect, it } from "vitest";
import { assertPublicHttpsIcsUrl } from "./ics-crypto";
import { parseIcsWindow } from "./ics-parse";
import { busyOnlyRecord, isBusyPlaceholder, presentExternalEvent } from "./external";

describe("assertPublicHttpsIcsUrl", () => {
  it("refuse http et les hôtes locaux", () => {
    expect(assertPublicHttpsIcsUrl("http://calendar.google.com/x.ics").ok).toBe(false);
    expect(assertPublicHttpsIcsUrl("https://127.0.0.1/x.ics").ok).toBe(false);
    expect(assertPublicHttpsIcsUrl("https://192.168.1.2/x.ics").ok).toBe(false);
  });

  it("accepte https public et convertit webcal", () => {
    const ok = assertPublicHttpsIcsUrl("webcal://calendar.google.com/calendar/ical/test.ics");
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.host).toBe("calendar.google.com");
  });

  it("refuse une page de partage Google sans iCal", () => {
    const result = assertPublicHttpsIcsUrl("https://calendar.google.com/calendar/u/0?tab=mc");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/Adresse secrète/i);
  });

  it("convertit un embed Google public en URL iCal", () => {
    const result = assertPublicHttpsIcsUrl(
      "https://calendar.google.com/calendar/embed?src=demo%40gmail.com&ctz=Europe/Paris",
    );
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.url).toContain("/ical/");
    if (result.ok) expect(result.url).toContain("/public/basic.ics");
  });
});

describe("presentExternalEvent", () => {
  const row = {
    eventId: "ext-1",
    user_id: "jessica",
    label: "Google perso",
    import_mode: "full" as const,
    title: "Dentiste",
    location: "Caen",
    starts_at: "2026-12-02T09:00:00.000Z",
    ends_at: "2026-12-02T10:00:00.000Z",
    all_day: false,
  };

  it("montre le titre à toute l’équipe en mode full", () => {
    expect(presentExternalEvent(row, "jessica").title).toBe("Dentiste");
    expect(presentExternalEvent(row, "jessica").locationLabel).toBe("Caen");
    expect(presentExternalEvent(row, "timmy").title).toBe("Dentiste");
    expect(presentExternalEvent(row, "timmy").locationLabel).toBe("Caen");
  });

  it("affiche une plage sans détail en busy_only, y compris pour l’équipe", () => {
    const busy = presentExternalEvent({ ...row, import_mode: "busy_only" }, "timmy");
    expect(busy.title).toBe("Hors Byound");
    expect(busy.readOnly).toBe(true);
    expect(isBusyPlaceholder(busy)).toBe(false);
  });

  it("masque seulement les titres Occupé/Busy importés, pas les agendas des collègues", () => {
    expect(isBusyPlaceholder(presentExternalEvent(row, "timmy"))).toBe(false);
    expect(isBusyPlaceholder(presentExternalEvent({ ...row, import_mode: "busy_only" }, "jessica"))).toBe(false);
    expect(isBusyPlaceholder(presentExternalEvent({ ...row, title: "Occupé" }, "jessica"))).toBe(true);
    expect(isBusyPlaceholder({ title: "Occupé", isExternal: false, isPrivateMasked: false })).toBe(true);
  });
});

describe("parseIcsWindow busy_only", () => {
  it("n’extrait pas de titre en mode occupé", () => {
    const ics = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
UID:test-1
DTSTART:20261203T090000Z
DTEND:20261203T100000Z
SUMMARY:Secret
LOCATION:Paris
END:VEVENT
END:VCALENDAR`;
    const items = parseIcsWindow(
      ics,
      { from: new Date("2026-12-01T00:00:00.000Z"), to: new Date("2026-12-10T00:00:00.000Z") },
      "busy_only",
    );
    expect(items).toHaveLength(1);
    expect(items[0]?.title).toBe("");
    expect(items[0]?.location).toBe("");
    expect(busyOnlyRecord(items[0]!).title).toBeNull();
  });

  it("extrait un lien visio dans la description", () => {
    const ics = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
UID:meet-1
DTSTART:20261203T090000Z
DTEND:20261203T100000Z
SUMMARY:Point
LOCATION:Caen
DESCRIPTION:Rejoindre : https://meet.google.com/abc-defg-hij
END:VEVENT
END:VCALENDAR`;
    const items = parseIcsWindow(
      ics,
      { from: new Date("2026-12-01T00:00:00.000Z"), to: new Date("2026-12-10T00:00:00.000Z") },
      "full",
    );
    expect(items[0]?.location).toBe("Caen");
    expect(items[0]?.visioUrl).toContain("meet.google.com");
  });

  it("lit un créneau Europe/Paris (format Google)", () => {
    const ics = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
UID:tz-1
DTSTART;TZID=Europe/Paris:20261203T140000
DTEND;TZID=Europe/Paris:20261203T150000
SUMMARY:Appel
END:VEVENT
END:VCALENDAR`;
    const items = parseIcsWindow(
      ics,
      { from: new Date("2026-12-01T00:00:00.000Z"), to: new Date("2026-12-10T00:00:00.000Z") },
      "full",
    );
    expect(items.length).toBeGreaterThan(0);
    expect(items[0]?.title).toBe("Appel");
  });
});
