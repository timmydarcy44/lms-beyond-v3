import { FormateurFormationBuilderWhite } from "@/app/dashboard/formateur/formations/new/page";

export const dynamic = "force-dynamic";

export default function SuperLmsNewModulePage() {
  return (
    <div className="super-lms-light min-h-screen bg-[#F4F4F1] text-slate-900">
      <FormateurFormationBuilderWhite
        byoundOwned
        asModule
        editorBase="/super/lms/modules"
        returnTo="/super/lms/modules"
      />
    </div>
  );
}
