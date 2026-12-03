import { describe, expect, it } from "vitest";
import {
  assignNotesReason,
  btocCommercialKind,
  btocCommercialLabel,
  btocInvoiceCommercialMention,
  parseBtocAssignReason,
  titlesLookSame,
} from "@/lib/control/btoc-commercial";

describe("btoc commercial assignment", () => {
  it("rapproche neuroéducation et fondamentaux des neurosciences / neuroéducation", () => {
    expect(
      titlesLookSame("Fondamentaux de la neuroéducation", "Les fondamentaux de la neuroéducation"),
    ).toBe(true);
  });

  it("traite payee_hors_site comme vendue, pas offerte", () => {
    expect(
      btocCommercialKind({
        origin: "assignee",
        dossierNotes: "Assignation BtoC (payee_hors_site) · devis accepté",
      }),
    ).toBe("vendue");
    expect(btocCommercialLabel("vendue")).toBe("Vendue");
  });

  it("mentionne seulement l’offre quand c’est offerte", () => {
    expect(
      btocCommercialKind({ origin: "assignee", grantReason: "offerte" }),
    ).toBe("offerte");
    expect(btocInvoiceCommercialMention("offerte")).toMatch(/offerte/i);
    expect(btocInvoiceCommercialMention("vendue")).toMatch(/vendue/i);
  });

  it("considère une assignation sans motif comme vendue", () => {
    expect(parseBtocAssignReason("")).toBe("vendue");
    expect(btocCommercialKind({ origin: "assignee" })).toBe("vendue");
    expect(assignNotesReason("vendue")).toBe("payee_hors_site");
  });
});
