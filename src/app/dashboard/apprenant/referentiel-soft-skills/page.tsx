import { SoftSkillsReferentialView } from "@/components/soft-skills/soft-skills-referential-view";
import { APPRENANT_PAGE_SHELL } from "@/lib/apprenant/connect-nav";

export default function ApprenantSoftSkillsReferentialPage() {
  return (
    <div className={APPRENANT_PAGE_SHELL}>
      <SoftSkillsReferentialView tone="dark" />
    </div>
  );
}
