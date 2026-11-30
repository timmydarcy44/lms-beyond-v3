import { describe, expect, it } from "vitest";

import {
  ALTERNATIVE_BTS_HUB,
  ALTERNATIVE_BTS_LIST,
  ALTERNATIVE_BTS_PAGES,
  alternativeBtsJsonLd,
} from "../alternative-bts";

const FORBIDDEN = [/équivalent au BTS/i, /vaut un BTS/i, /=\s*BTS/i, /BTS NDRC\s*=\s*NTC/i];

function dumpCopy() {
  const chunks = [
    ALTERNATIVE_BTS_HUB.chapo,
    ALTERNATIVE_BTS_HUB.h1,
    ...ALTERNATIVE_BTS_HUB.faq.flatMap((item) => [item.question, item.answer]),
    ...ALTERNATIVE_BTS_LIST.flatMap((page) => [
      page.enBref,
      page.whenBtsBetter,
      ...page.reasons.flatMap((item) => [item.title, item.body]),
      ...page.faq.flatMap((item) => [item.question, item.answer]),
    ]),
  ];
  return chunks.join("\n");
}

describe("alternatives au BTS", () => {
  it("ne prétend pas que le titre pro vaut un BTS", () => {
    const text = dumpCopy();
    for (const pattern of FORBIDDEN) {
      expect(text).not.toMatch(pattern);
    }
  });

  it("expose une config par BTS sans nouveau gabarit", () => {
    expect(ALTERNATIVE_BTS_PAGES.ndrc.titreShort).toBe("NTC");
    expect(ALTERNATIVE_BTS_PAGES.mco.titreShort).toBe("MEM");
    expect(ALTERNATIVE_BTS_PAGES.gpme.titreShort).toBe("RPMS");
    expect(ALTERNATIVE_BTS_PAGES.gpme.duration).toBeNull();
  });

  it("ajoute Course + FAQ + fil d’Ariane sur une page dédiée", () => {
    const types = alternativeBtsJsonLd(ALTERNATIVE_BTS_PAGES.ndrc).map((item) => item["@type"]);
    expect(types).toEqual(expect.arrayContaining(["BreadcrumbList", "FAQPage", "Course"]));
  });
});
