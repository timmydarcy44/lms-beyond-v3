import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { impersonationBlock } from "@/lib/control/guard";

describe("praticien preview guard", () => {
  it("laisse passer l’espace praticien quand le cookie d’accompagnement est présent", async () => {
    const req = new NextRequest("https://edgebs.fr/api/expert/care/invoices", {
      method: "POST",
      headers: { cookie: "byound_praticien_preview=pp1.token" },
    });
    const res = await impersonationBlock(req);
    expect(res).toBeNull();
  });

  it("masque toujours le Care apprenant sous preview learner", async () => {
    const req = new NextRequest("https://edgebs.fr/api/beyond-care/learner/dashboard", {
      headers: { cookie: "byound_learner_preview=token" },
    });
    const res = await impersonationBlock(req);
    expect(res?.status).toBe(403);
  });
});
