import { describe, expect, it } from "vitest";
import { cfaAccessEmailCopy } from "./access-code";

describe("cfaAccessEmailCopy — admission", () => {
  it("félicite un compte existant et donne la marche à suivre", () => {
    const copy = cfaAccessEmailCopy({
      context: "apprenant_admitted_existing",
      firstName: "Inès",
      learnerName: "Inès Salmon",
      companyName: "",
      cfaName: "Byound",
      accessUrl: "https://www.byound.fr/ecole/candidater?resume=abc",
    });
    expect(copy.subject).toMatch(/Félicitations/i);
    expect(copy.html).toMatch(/admis/i);
    expect(copy.html).toMatch(/pièce d’identité/i);
    expect(copy.html).toMatch(/Finaliser mon inscription/);
    expect(copy.html).not.toMatch(/Parcours disponible/);
  });

  it("félicite un nouveau compte et joint le code", () => {
    const copy = cfaAccessEmailCopy({
      context: "apprenant_admitted_new",
      firstName: "Inès",
      learnerName: "Inès Salmon",
      companyName: "",
      cfaName: "Byound",
      code: "123456",
      accessUrl: "https://www.byound.fr/apprenant/connexion",
    });
    expect(copy.subject).toMatch(/Félicitations/i);
    expect(copy.html).toMatch(/123 456/);
    expect(copy.html).toMatch(/Finaliser mon inscription/);
  });
});
