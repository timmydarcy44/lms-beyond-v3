import { describe, expect, it } from "vitest";
import { publicObjectif, toObjectifRow } from "@/lib/salarie/objectifs-model";

describe("publicObjectif", () => {
  it("ne reprend pas de notes RH et masque un objectif non visible", () => {
    const row = toObjectifRow({
      id: "hidden",
      kind: "objective",
      title: "Note interne",
      hr_notes: "secret",
      visible_to_employee: false,
      target_value: 10,
      created_at: "2026-01-01",
    });
    const pub = publicObjectif(row);
    expect(JSON.stringify(pub)).not.toMatch(/secret|hr_notes/);
    expect(row.visible_to_employee).toBe(false);
  });

  it("marque À préciser sans cible", () => {
    const pub = publicObjectif(
      toObjectifRow({
        id: "vague",
        kind: "objective",
        title: "CA",
        created_at: "2026-01-01",
      }),
    );
    expect(pub.ui_status).toBe("needs_clarification");
    expect(pub.progress_pct).toBeNull();
  });
});
