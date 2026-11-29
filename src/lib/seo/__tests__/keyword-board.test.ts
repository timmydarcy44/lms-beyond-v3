import { describe, expect, it } from "vitest";
import { buildKeywordRows, buildKeywordTargetGaps, positionBand, queryMatchesTarget } from "../keyword-board";
import { edgeLabPathForPublic } from "../revalidate-published";

describe("keyword board", () => {
  it("bands positions", () => {
    expect(positionBand(3.2)).toBe("p1");
    expect(positionBand(14)).toBe("p2");
    expect(positionBand(41)).toBe("beyond");
  });

  it("matches strategy targets loosely", () => {
    expect(queryMatchesTarget("organisme de formation IA et management", "organisme de formation IA et management")).toBe(
      true,
    );
    expect(
      queryMatchesTarget("organisme de formation IA et management france", "organisme de formation IA et management"),
    ).toBe(true);
    expect(queryMatchesTarget("bts mco", "organisme de formation IA et management")).toBe(false);
  });

  it("flags strategy targets and missing gaps", () => {
    const rows = buildKeywordRows(
      [
        {
          query: "organisme de formation IA et management",
          impressions: 80,
          clicks: 4,
          position: 8.2,
          page: "/business",
        },
        { query: "byound", impressions: 200, clicks: 20, position: 4, page: "/" },
      ],
      new Map([["byound", 5]]),
    );
    expect(rows[0]?.isTarget).toBe(true);
    expect(rows[1]?.positionDelta).toBe(-1);
    const gaps = buildKeywordTargetGaps(rows);
    expect(gaps.some((item) => item.found && item.page === "/business")).toBe(true);
    expect(gaps.some((item) => !item.found)).toBe(true);
  });
});

describe("revalidate paths", () => {
  it("maps public URLs to the edge-lab page tree", () => {
    expect(edgeLabPathForPublic("/")).toBe("/edge-lab");
    expect(edgeLabPathForPublic("/business")).toBe("/edge-lab/business");
    expect(edgeLabPathForPublic("/edge-lab/contact")).toBe("/edge-lab/contact");
  });
});
