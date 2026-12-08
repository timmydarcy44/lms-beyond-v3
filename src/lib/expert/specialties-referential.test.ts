import { describe, expect, it } from "vitest";
import {
  addCustomSpecialtyKey,
  buildSpecialtiesPayload,
  EMPTY_SPECIALTIES_PROFILE,
  makeSpecialtyKey,
  pruneSpecialtyKeys,
} from "./specialties-referential";

describe("compétences libres expert", () => {
  it("conserve une compétence hors liste", () => {
    const keys = addCustomSpecialtyKey([], ["ia"], "Agents conversationnels");
    expect(keys).toEqual([makeSpecialtyKey("custom", "Agents conversationnels")]);
    const payload = buildSpecialtiesPayload({
      ...EMPTY_SPECIALTIES_PROFILE,
      domainIds: ["ia"],
      specialtyKeys: keys,
      formats: ["Visio"],
      audiences: ["Salariés"],
    });
    expect(payload.specialties).toContain("Agents conversationnels");
  });

  it("garde les compétences libres si un domaine est décoché", () => {
    const keys = addCustomSpecialtyKey([makeSpecialtyKey("ia", "Prompt Engineering")], ["ia"], "Fine-tuning");
    const pruned = pruneSpecialtyKeys(keys, []);
    expect(pruned).toEqual([makeSpecialtyKey("custom", "Fine-tuning")]);
  });
});
