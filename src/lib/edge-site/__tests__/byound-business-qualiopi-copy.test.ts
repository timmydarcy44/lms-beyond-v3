import { describe, expect, it } from "vitest";
import { BYOUND_BUSINESS_QUALIOPI_FAQ } from "@/lib/edge-site/byound-business-qualiopi";
import { readFileSync } from "node:fs";
import { join } from "node:path";

describe("copy publique Qualiopi Business", () => {
  it("n’emploie pas les formulations interdites", () => {
    const blob = BYOUND_BUSINESS_QUALIOPI_FAQ.map((item) => `${item.question} ${item.answer}`).join(" ");
    expect(blob.toLowerCase()).not.toContain("formations certifiées qualiopi");
    expect(blob.toLowerCase()).not.toContain("agréé qualiopi");
  });

  it("garde le logo et le certificat officiels dans public/", () => {
    const logo = join(process.cwd(), "public/brand/qualiopi-processus-certifie-fond-clair.png");
    const cert = join(process.cwd(), "public/qualiopi/certificat-qualiopi-994711-1.pdf");
    expect(readFileSync(logo).length).toBeGreaterThan(1000);
    expect(readFileSync(cert).subarray(0, 4).toString()).toBe("%PDF");
  });
});
