import { describe, expect, it } from "vitest";
import { csvIdentityKey, normalizeImportedPhone, parseCareClientCsv, parseFrDate } from "@/lib/expert/care-client-csv";

const CABINET_HEADER =
  'ID;Genre;Nom;Prénom;Email;"Email 2";"Email 3";"Date de naissance";Téléphone;"Téléphone 2";"Téléphone 3";Adresse;Ville;"Code Postal";Pays;Note;Anamnèse;Communication;Provenance;"Commentaire provenance";"Nombre de RDV passés";"Date dernier RDV";"Nombre de RDV futurs";"Date prochain RDV";"Annulation pro";"Annulation patient";Absent;"Dernier lieu";"Dernier motif";"Dernier professionnel";"Créé le";"Liste d\'attente";"Date de prise en charge";"Délai [jours]";"Blacklisté le";"Archivé le"';

describe("import cabinet CSV", () => {
  it("normalizes Excel phones and French dates", () => {
    expect(normalizeImportedPhone("'+33609265938")).toBe("0609265938");
    expect(parseFrDate("26/08/2013")).toBe("2013-08-26");
    expect(parseFrDate("13/11/2024 18:00")).toBe("2024-11-13T18:00:00");
  });

  it("imports a Doctolib-like row without full address", () => {
    const csv = `${CABINET_HEADER}
4190530;;DUPONT;Lina;parent.dupont@example.com;;;26/08/2013;'+33609265938;;;;;;;;;;;;2;"13/11/2024 18:00";0;;0;0;1;"Jessica CONTENTIN";"Consultation de suivi";"Jessica CONTENTIN";"18/08/2025 09:47";;;;;`;
    const parsed = parseCareClientCsv(csv);
    expect(parsed.error).toBeNull();
    expect(parsed.skipped).toHaveLength(0);
    expect(parsed.rows).toHaveLength(1);
    const row = parsed.rows[0];
    expect(row.first_name).toBe("Lina");
    expect(row.last_name).toBe("DUPONT");
    expect(row.phone).toBe("0609265938");
    expect(row.client_kind).toBe("enfant");
    expect(row.appointments_done).toBe(2);
    expect(row.last_reason).toBe("Consultation de suivi");
    expect(row.no_show_count).toBe(1);
    expect(row.address_line).toBe("");
  });

  it("keeps two patients who share a parent email", () => {
    const csv = `${CABINET_HEADER}
1;;DUPONT;Lina;famille@example.com;;;26/08/2013;'+33600000001;;;;;;;;;;;;;;;;;;;;;;;;
2;;DUPONT;Leo;famille@example.com;;;02/04/2016;'+33600000001;;;;;;;;;;;;;;;;;;;;;;;;`;
    const parsed = parseCareClientCsv(csv);
    expect(parsed.rows).toHaveLength(2);
    expect(csvIdentityKey(parsed.rows[0])).not.toBe(csvIdentityKey(parsed.rows[1]));
  });

  it("still accepts the Byound comma template", () => {
    const csv = `prenom,nom,email,telephone,adresse,code_postal,ville,notes
Marie,Durand,marie.durand@example.com,0612345678,1 rue Test,14000,Caen,Suivi mensuel`;
    const parsed = parseCareClientCsv(csv);
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.rows[0]?.city).toBe("Caen");
    expect(parsed.rows[0]?.notes).toBe("Suivi mensuel");
  });

  it("merges anamnese into private notes", () => {
    const csv = `${CABINET_HEADER}
1;f;MARTIN;Claire;claire@example.com;;;07/09/2002;'+33612434285;;;"12 rue Test";CAEN;14000;fr;"Note courte";"Contexte familial";;ok;;;2;"03/09/2024 09:30";0;;0;0;0;"Cabinet";"Consultation de suivi";"Jessica";"04/11/2025 23:42";;;;;`;
    const parsed = parseCareClientCsv(csv);
    expect(parsed.rows[0]?.notes).toContain("Anamnèse");
    expect(parsed.rows[0]?.notes).toContain("Contexte familial");
    expect(parsed.rows[0]?.notes).toContain("Note courte");
    expect(parsed.rows[0]?.city).toBe("CAEN");
    expect(parsed.rows[0]?.client_kind).toBe("adulte");
  });
});
