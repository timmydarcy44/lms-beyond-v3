import { SoftSkillsReferentialView } from "@/components/soft-skills/soft-skills-referential-view";
import { SALARIE_PAGE_SHELL } from "@/lib/salarie/connect-nav";

export default function SalarieSoftSkillsReferentialPage() {
  return (
    <div className={`${SALARIE_PAGE_SHELL} min-h-screen bg-[#F4F5F7] text-[#14151A]`}>
      <SoftSkillsReferentialView tone="light" />
    </div>
  );
}
