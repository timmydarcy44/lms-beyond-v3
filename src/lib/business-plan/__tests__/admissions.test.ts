import { describe, expect, it } from "vitest";
import { countAdmittedStock } from "../admissions";

describe("countAdmittedStock", () => {
  const range = { start: "2027-09-01", end: "2028-08-31", months: ["2027-09", "2027-10"] };

  it("counts an admitted learner even if the date is before the exercice", () => {
    const result = countAdmittedStock(
      [
        {
          status: "admitted",
          admitted_at: "2026-11-04T10:00:00.000Z",
          first_name: "Inès",
          last_name: "Salmon",
          email: "ines@example.com",
        },
      ],
      range,
    );
    expect(result.admittedTotal).toBe(1);
    expect(result.admittedNames).toEqual(["Inès Salmon"]);
    expect(result.admissionsByMonth["2027-09"]).toBe(0);
  });

  it("dedupes the same person by email", () => {
    const result = countAdmittedStock(
      [
        { status: "admitted", email: "ines@example.com", first_name: "Inès", last_name: "Salmon" },
        { status: "contract", email: "ines@example.com", first_name: "Inès", last_name: "Salmon" },
      ],
      range,
    );
    expect(result.admittedTotal).toBe(1);
  });
});
