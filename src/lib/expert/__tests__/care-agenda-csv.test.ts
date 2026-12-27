import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { enrichAppointmentLabels } from "@/lib/care/appointment-label";
import { isAgendaCsv, parseCareAgendaCsv } from "@/lib/expert/care-agenda-csv";
import { parseCsvRecords } from "@/lib/expert/csv-parse";
import { encodeSlotRule, slotImportIdFromRule, slotMotifFromRule, slotStatusFromRule } from "@/lib/expert/space-model";
import type { ExpertSlot } from "@/lib/expert/space-model";

const AGENDA_HEADER =
  'ID;"Début (Europe/Paris)";"Fin (Europe/Paris)";Durée;Status;Motif;Note;Titre;Description;Réservation;Facture;"ID Patient";Genre;Prénom;Nom;"Date de naissance";Email;Téléphone;Adresse;"Code Postal";Ville;Pays;Anamnèse;"1er RDV";Complémentaire;"Note complémentaire";Professionnel;Lieu;"Date de création"';

function csvCell(value: string) {
  if (/[;"\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function agendaCsv(rows: Array<Record<string, string>>) {
  const headers = parseCsvRecords(AGENDA_HEADER)[0] ?? [];
  const body = rows.map((row) => headers.map((header) => csvCell(row[header] ?? "")).join(";"));
  return [AGENDA_HEADER, ...body].join("\n");
}

describe("import agenda CSV", () => {
  it("detects an agenda export", () => {
    expect(isAgendaCsv(AGENDA_HEADER)).toBe(true);
    expect(isAgendaCsv("prenom,nom,email\nMarie,Durand,marie@example.com")).toBe(false);
  });

  it("parses past, future, cancelled and first-visit rows", () => {
    const csv = agendaCsv([
      {
        ID: "1001",
        "Début (Europe/Paris)": "2024-03-12 10:00",
        "Fin (Europe/Paris)": "2024-03-12 10:50",
        Status: "Terminé",
        Motif: "Consultation de suivi",
        Description: "<p>Compte rendu</p><p>ligne 2</p>",
        Réservation: "Cabinet",
        "ID Patient": "p-1",
        Prénom: "Lina",
        Nom: "DUPONT",
        "Date de naissance": "26/08/2013",
        Email: "famille@example.com",
        "1er RDV": "Non",
      },
      {
        ID: "1002",
        "Début (Europe/Paris)": "2027-01-05 14:00",
        "Fin (Europe/Paris)": "2027-01-05 14:50",
        Status: "À venir",
        Motif: "Bilan attention",
        Réservation: "En ligne",
        "ID Patient": "p-1",
        Prénom: "Lina",
        Nom: "DUPONT",
        "Date de naissance": "26/08/2013",
        Email: "famille@example.com",
        "1er RDV": "Oui",
      },
      {
        ID: "1003",
        "Début (Europe/Paris)": "2024-06-01 09:00",
        "Fin (Europe/Paris)": "2024-06-01 09:50",
        Status: "Annulé - Patient",
        Motif: "Consultation",
        Réservation: "Cabinet",
        "ID Patient": "p-2",
        Prénom: "Leo",
        Nom: "DUPONT",
        "Date de naissance": "02/04/2016",
        Email: "famille@example.com",
      },
      {
        ID: "1004",
        "Début (Europe/Paris)": "2024-06-02 09:00",
        "Fin (Europe/Paris)": "2024-06-02 09:50",
        Status: "Absent",
        Motif: "Consultation",
        Réservation: "Cabinet",
        "ID Patient": "p-2",
        Prénom: "Leo",
        Nom: "DUPONT",
        "Date de naissance": "02/04/2016",
        Email: "famille@example.com",
      },
    ]);
    const parsed = parseCareAgendaCsv(csv);
    expect(parsed.error).toBeNull();
    expect(parsed.rows).toHaveLength(4);
    expect(parsed.rows[0]?.status).toBe("termine");
    expect(parsed.rows[0]?.report).toContain("Compte rendu");
    expect(parsed.rows[0]?.report).toContain("ligne 2");
    expect(parsed.rows[1]?.status).toBe("a_venir");
    expect(parsed.rows[1]?.format).toBe("visio");
    expect(parsed.rows[1]?.firstVisit).toBe(true);
    expect(parsed.rows[1]?.motif).toBe("Premier rendez-vous");
    expect(parsed.rows[2]?.status).toBe("annule_patient");
    expect(parsed.rows[3]?.status).toBe("absent");
    expect(parsed.rows[3]?.noShow).toBe(true);
    expect(parsed.rows[0]?.email).toBe(parsed.rows[2]?.email);
  });

  it("keeps quoted HTML with newlines as one row", () => {
    const csv = `${AGENDA_HEADER}
1;2024-03-12 10:00;2024-03-12 10:50;50;Terminé;Consultation;;Titre;"<p>Anamnèse
suite</p>";Cabinet;;p-1;;Lina;DUPONT;26/08/2013;lina@example.com;;;;;;;;;;;;;`;
    const parsed = parseCareAgendaCsv(csv);
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.rows[0]?.report).toContain("Anamnèse");
    expect(parsed.rows[0]?.report).toContain("suite");
  });

  it("round-trips import metadata on the slot rule", () => {
    const rule = encodeSlotRule("rendez_vous", false, "11111111-1111-4111-8111-111111111111", "Lina DUPONT", {
      importId: "1001",
      status: "termine",
      motif: "Consultation de suivi",
    });
    expect(slotImportIdFromRule(rule)).toBe("1001");
    expect(slotStatusFromRule(rule)).toBe("termine");
    expect(slotMotifFromRule(rule)).toBe("Consultation de suivi");
  });

  it("does not count cancelled visits when labelling motifs", () => {
    const slots: ExpertSlot[] = [
      {
        id: "a",
        startsAt: "2024-01-01T09:00:00.000Z",
        endsAt: "2024-01-01T10:00:00.000Z",
        format: "presentiel",
        kind: "rendez_vous",
        location: "Cabinet",
        missionId: null,
        title: null,
        client: "Lina",
        clientId: "c1",
        importStatus: "annule_patient",
      },
      {
        id: "b",
        startsAt: "2024-02-01T09:00:00.000Z",
        endsAt: "2024-02-01T10:00:00.000Z",
        format: "presentiel",
        kind: "rendez_vous",
        location: "Cabinet",
        missionId: null,
        title: null,
        client: "Lina",
        clientId: "c1",
      },
    ];
    const labeled = enrichAppointmentLabels(slots);
    expect(labeled.find((item) => item.id === "b")?.reason).toBe("Premier rendez-vous");
  });
});

const REAL_AGENDA = "/Users/timmydarcy/Downloads/Jessica CONTENTIN - Agenda - 27-12-2026.csv";

describe.skipIf(!existsSync(REAL_AGENDA))("Jessica agenda export", () => {
  it("parses the cabinet agenda file without dropping quoted rows", () => {
    const parsed = parseCareAgendaCsv(readFileSync(REAL_AGENDA, "utf8"));
    expect(parsed.error).toBeNull();
    expect(parsed.rows.length).toBeGreaterThan(2000);
    const byStatus = parsed.rows.reduce<Record<string, number>>((acc, row) => {
      acc[row.status] = (acc[row.status] ?? 0) + 1;
      return acc;
    }, {});
    expect(byStatus.termine).toBeGreaterThan(1000);
    expect((byStatus.a_venir ?? 0) + (byStatus.termine ?? 0)).toBeGreaterThan(0);
    expect((byStatus.annule_patient ?? 0) + (byStatus.annule_pro ?? 0)).toBeGreaterThan(0);
  });
});
