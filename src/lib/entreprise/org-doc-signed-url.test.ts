import { describe, expect, it } from "vitest";
import { signOrgDocQuery, verifyOrgDocQuery, withSignedQuery } from "./org-doc-signed-url";

describe("org doc signed url", () => {
  it("accepte un jeton du bon organisme et refuse un autre", () => {
    const query = signOrgDocQuery({ orgId: "org-a", kind: "invoice", id: "inv-1" });
    const params = new URLSearchParams(query);
    expect(verifyOrgDocQuery(params, { orgId: "org-a", kind: "invoice", id: "inv-1" })).toEqual({ ok: true });
    expect(verifyOrgDocQuery(params, { orgId: "org-b", kind: "invoice", id: "inv-1" }).ok).toBe(false);
  });

  it("compose les querystrings déjà présentes", () => {
    expect(withSignedQuery("/x?group=all", "t=1")).toBe("/x?group=all&t=1");
  });
});
