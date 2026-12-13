import { describe, expect, it } from "vitest";
import { byoundSeoCatalog } from "../catalog";

describe("byoundSeoCatalog", () => {
  const paths = byoundSeoCatalog().map((item) => item.path);

  it("inclut les pages Byound School et Business actuelles", () => {
    expect(paths).toContain("/ecole");
    expect(paths).toContain("/ecole/candidater");
    expect(paths).toContain("/ecole/ntc/ai-business");
    expect(paths).toContain("/ecole/ntc/product-builder");
    expect(paths).toContain("/business");
    expect(paths).toContain("/business/former-vos-equipes");
    expect(paths).toContain("/contact");
    expect(paths).toContain("/alternative-bts-alternance");
    expect(paths).toContain("/alternative-bts-ndrc");
    expect(paths).toContain("/alternative-bts-mco");
    expect(paths).toContain("/alternative-bts-gpme");
    expect(paths).toContain("/formations");
    expect(paths).toContain("/formations/bachelor");
    expect(paths).not.toContain("/ecole/alternative-bts");
  });

  it("n’inclut pas les landing Edge devenues hors produit", () => {
    expect(paths).toContain("/formations");
    expect(paths).toContain("/formations/bts");
    expect(paths).toContain("/apprenants");
    expect(paths).not.toContain("/online");
    expect(paths).not.toContain("/alternance");
    expect(paths).not.toContain("/admissions");
  });
});
