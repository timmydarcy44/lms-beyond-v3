import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseInseeSmicHtml, pickCurrentSmic } from "./smic";

const FIXTURE = `
<h3>Salaire minimum interprofessionnel de croissance (Smic) en France hors Mayotte</h3>
<table>
<tr>
<th class="ligne total" scope="row">2026</th>
<td class="nombre ">12,51</td>
<td class="nombre ">1&nbsp;897,35</td>
<td class="nombre ">26/11/2026</td>
<td class="nombre ">01/12/2026</td>
</tr>
<tr>
<th class="ligne total" scope="row">2026</th>
<td class="nombre ">12,31</td>
<td class="nombre ">1&nbsp;867,02</td>
<td class="nombre ">22/05/2026</td>
<td class="nombre ">01/06/2026</td>
</tr>
</table>
<h3>Mayotte</h3>
`;

describe("INSEE SMIC parser", () => {
  it("reads hourly, monthly and effective date", () => {
    const rows = parseInseeSmicHtml(FIXTURE, new Date("2026-12-15T12:00:00Z"));
    expect(rows[0]).toMatchObject({
      hourlyBrut: 12.51,
      monthlyBrut: 1897.35,
      effectiveOn: "2026-12-01",
      joPublishedOn: "2026-11-26",
      source: "insee",
    });
  });

  it("picks the latest rate already in force", () => {
    const rows = parseInseeSmicHtml(FIXTURE, new Date("2026-12-15T12:00:00Z"));
    const current = pickCurrentSmic(rows, new Date("2026-12-15T12:00:00Z"));
    expect(current?.monthlyBrut).toBe(1897.35);
    expect(pickCurrentSmic(rows, new Date("2026-07-01T12:00:00Z"))?.monthlyBrut).toBe(1867.02);
  });

  it("parses the live INSEE table markup", () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const html = readFileSync(join(dir, "smic.insee-table.fixture.html"), "utf8");
    const wrapped = `<h3>Salaire minimum interprofessionnel de croissance (Smic) en France hors Mayotte</h3>${html}`;
    const current = pickCurrentSmic(parseInseeSmicHtml(wrapped), new Date("2026-12-15T12:00:00Z"));
    expect(current).toMatchObject({
      hourlyBrut: 12.51,
      monthlyBrut: 1897.35,
      effectiveOn: "2026-12-01",
    });
  });
});
