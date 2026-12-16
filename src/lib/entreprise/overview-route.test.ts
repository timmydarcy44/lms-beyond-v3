import { describe, expect, it } from "vitest";
import { ORGANISATION_OVERVIEW_SELECTS } from "./organisation-overview-selects";

describe("ORGANISATION_OVERVIEW_SELECTS", () => {
  it("garde logo_url tant qu’une colonne optionnelle manque", () => {
    const withLogo = ORGANISATION_OVERVIEW_SELECTS.filter((row) => row.includes("logo_url"));
    expect(withLogo.length).toBeGreaterThanOrEqual(5);
    expect(ORGANISATION_OVERVIEW_SELECTS[1]).not.toContain("formation_only");
    expect(ORGANISATION_OVERVIEW_SELECTS[1]).toContain("logo_url");
  });
});
