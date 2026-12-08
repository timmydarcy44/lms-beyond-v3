import { describe, expect, it } from "vitest";
import {
  agendaEventMatchesCompany,
  parseCompanyFileId,
  stripAgendaReportMarker,
} from "./meeting-report-file";

describe("agendaEventMatchesCompany", () => {
  it("relie un RDV Stade Malherbe à la fiche pipeline", () => {
    expect(
      agendaEventMatchesCompany("Rendez-vous Stade Malherbe Marion DESCHATEAUX", "STADE MALHERBE CAEN"),
    ).toBe(true);
  });

  it("ne relie pas un RDV générique à une autre entreprise", () => {
    expect(agendaEventMatchesCompany("Visio interne équipe", "STADE MALHERBE CAEN")).toBe(false);
  });
});

describe("parseCompanyFileId", () => {
  it("extrait un deal virtuel", () => {
    expect(parseCompanyFileId("deal_1a8790b1-3847-4e23-b173-60ae64b1bd24")).toEqual({
      kind: "deal",
      id: "1a8790b1-3847-4e23-b173-60ae64b1bd24",
    });
  });
});

describe("stripAgendaReportMarker", () => {
  it("retire le marqueur interne", () => {
    expect(stripAgendaReportMarker("[[agenda:4fe0a9dc-c8e8-41be-9d74-5429abebc75b]]\nCompte rendu")).toBe(
      "Compte rendu",
    );
  });
});
