import { describe, expect, it } from "vitest";
import { agendaWriteError } from "./mutations";

describe("agendaWriteError", () => {
  it("traduit une UUID PostgREST", () => {
    expect(agendaWriteError('invalid input syntax for type uuid: "company-1"')).toBe("Identifiant invalide.");
  });

  it("traduit une FK organisation", () => {
    expect(
      agendaWriteError(
        'insert or update on table "agenda_events" violates foreign key constraint "agenda_events_organization_id_fkey"',
      ),
    ).toMatch(/Organisation introuvable/);
  });
});
