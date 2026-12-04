import { describe, expect, it } from "vitest";
import { isByoundBusinessQualiopiPath } from "@/lib/edge-site/byound-business-qualiopi";

describe("isByoundBusinessQualiopiPath", () => {
  it("affiche la section sur les pages Byound Business", () => {
    expect(isByoundBusinessQualiopiPath("/business")).toBe(true);
    expect(isByoundBusinessQualiopiPath("/business/former-vos-equipes")).toBe(true);
    expect(isByoundBusinessQualiopiPath("/edge-lab/business/formations-entreprises")).toBe(true);
  });

  it("ne l’affiche pas sur l’école, la plateforme, Nevo", () => {
    expect(isByoundBusinessQualiopiPath("/ecole")).toBe(false);
    expect(isByoundBusinessQualiopiPath("/formations/bts")).toBe(false);
    expect(isByoundBusinessQualiopiPath("/business/gestion-competences")).toBe(false);
    expect(isByoundBusinessQualiopiPath("/note-app")).toBe(false);
    expect(isByoundBusinessQualiopiPath("/")).toBe(false);
  });
});
