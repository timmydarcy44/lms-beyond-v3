import { describe, expect, it } from "vitest";
import { groupMissionsByOwner, missionsDueOnDay, ownerIdsForMission } from "./daily-objectif";

describe("missionsDueOnDay", () => {
  const base = {
    id: "1",
    title: "Relancer Inolya",
    dueDate: "2026-12-16",
    status: "a_faire",
    createdBy: "timmy",
    assigneeIds: ["timmy"],
  };

  it("ignore une journée sans mission", () => {
    expect(missionsDueOnDay([{ ...base, dueDate: "2026-12-17" }], "2026-12-16")).toEqual([]);
    expect(missionsDueOnDay([{ ...base, status: "fait" }], "2026-12-16")).toEqual([]);
  });

  it("prend uniquement les missions du jour", () => {
    const rows = missionsDueOnDay(
      [
        base,
        { ...base, id: "2", title: "Plus tard", dueDate: "2026-12-18" },
      ],
      "2026-12-16",
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.title).toBe("Relancer Inolya");
  });
});

describe("ownerIdsForMission", () => {
  it("envoie aux assignés, sinon au créateur", () => {
    expect(ownerIdsForMission({ createdBy: "a", assigneeIds: ["b", "c"] })).toEqual(["b", "c"]);
    expect(ownerIdsForMission({ createdBy: "a", assigneeIds: [] })).toEqual(["a"]);
  });
});

describe("groupMissionsByOwner", () => {
  it("regroupe plusieurs missions sur la même personne", () => {
    const grouped = groupMissionsByOwner([
      { id: "1", title: "A", withLabel: "", ownerIds: ["timmy"] },
      { id: "2", title: "B", withLabel: "", ownerIds: ["timmy", "jessica"] },
    ]);
    expect(grouped.get("timmy")?.map((row) => row.title)).toEqual(["A", "B"]);
    expect(grouped.get("jessica")?.map((row) => row.title)).toEqual(["B"]);
  });
});
