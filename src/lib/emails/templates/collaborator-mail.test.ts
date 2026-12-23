import { describe, expect, it } from "vitest";
import { getCollaboratorTestEmail } from "./collaborator-mail";

describe("getCollaboratorTestEmail", () => {
  it("ne dit pas que la RH a le résultat si le partage est refusé", () => {
    const mail = getCollaboratorTestEmail({
      firstName: "Stéphanie",
      testLabel: "test comportemental",
      companyName: "Inolya",
      sharedWithHr: false,
    });
    expect(mail.html).toContain("n'a pas été transmis à votre responsable RH");
    expect(mail.html).not.toContain("Votre équipe RH peut maintenant en tenir compte");
    expect(mail.html).not.toContain("pour Inolya");
  });

  it("confirme le partage seulement après accord", () => {
    const mail = getCollaboratorTestEmail({
      firstName: "Stéphanie",
      testLabel: "test comportemental",
      sharedWithHr: true,
    });
    expect(mail.html).toContain("Vous avez autorisé le partage");
    expect(mail.html).toContain("équipe RH peut maintenant en tenir compte");
  });
});
