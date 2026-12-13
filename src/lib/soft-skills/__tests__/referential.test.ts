import { describe, expect, it } from "vitest";
import { SOFT_SKILLS } from "@/lib/soft-skills/questions";
import { findSoftSkillReferential, SOFT_SKILLS_REFERENTIAL } from "@/lib/soft-skills/referential";

describe("soft skills referential", () => {
  it("contient les 20 compétences du diagnostic", () => {
    expect(SOFT_SKILLS_REFERENTIAL).toHaveLength(20);
    expect(new Set(SOFT_SKILLS_REFERENTIAL.map((item) => item.slug)).size).toBe(20);
  });

  it("retrouve chaque libellé du questionnaire", () => {
    for (const skill of SOFT_SKILLS) {
      expect(findSoftSkillReferential(skill.titre)?.definition).toBeTruthy();
    }
  });

  it("distingue écoute et empathie", () => {
    const listen = findSoftSkillReferential("Écoute active");
    const empathy = findSoftSkillReferential("Empathie");
    expect(listen?.notToConfuse).toMatch(/empathie/i);
    expect(empathy?.title).toBe("Empathie");
    expect(listen?.title).toBe("Écoute");
  });
});
