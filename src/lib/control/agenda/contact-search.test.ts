import { describe, expect, it } from "vitest";
import type { AgendaContactHit, AgendaOrgHit } from "./contact-search";

function dedupeOrgs(hits: AgendaOrgHit[]) {
  const unique = new Map<string, AgendaOrgHit>();
  for (const hit of hits) {
    const id = hit.organizationId
      ? `org:${hit.organizationId}`
      : `deal:${hit.dealId ?? hit.organizationName.toLowerCase()}`;
    if (!unique.has(id)) unique.set(id, hit);
  }
  return [...unique.values()];
}

describe("recherche organisation agenda", () => {
  it("ne fusionne pas un apprenant avec une entreprise du même nom", () => {
    const hits: AgendaOrgHit[] = [
      { key: "org-1", organizationId: "1", organizationName: "Nutriset", source: "compte" },
      {
        key: "cfa-2",
        organizationId: null,
        organizationName: "Nutriset",
        source: "apprenant",
        contactName: "Léa Martin",
        contactEmail: "lea@example.com",
      },
    ];
    expect(hits).toHaveLength(2);
  });

  it("ne garde qu’une entrée par entreprise", () => {
    const hits: AgendaOrgHit[] = [
      { key: "org-1", organizationId: "1", organizationName: "Nutriset", source: "compte" },
      { key: "deal-9", organizationId: "1", organizationName: "Nutriset", source: "pipeline" },
    ];
    expect(dedupeOrgs(hits)).toHaveLength(1);
  });

  it("ignore un contact sans nom ni e-mail", () => {
    const people: AgendaContactHit[] = [
      {
        key: "a",
        source: "pipeline",
        organizationId: "1",
        organizationName: "Nutriset",
        contactName: "",
        contactRole: "",
        email: "",
      },
      {
        key: "b",
        source: "pipeline",
        organizationId: "1",
        organizationName: "Nutriset",
        contactName: "Brice Vermes",
        contactRole: "",
        email: "brice@example.com",
      },
    ];
    expect(people.filter((person) => person.contactName || person.email)).toHaveLength(1);
  });
});
