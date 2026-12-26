import { CareAvailabilityEditor } from "@/components/expert/care-availability-editor";
import { loadCareExpertWorkspace } from "@/lib/care/expert-workspace";

export const dynamic = "force-dynamic";

export default async function PraticienDisponibilitesPage() {
  const workspace = await loadCareExpertWorkspace();
  return (
    <div className="px-4 py-6 md:px-8">
      <CareAvailabilityEditor rules={workspace.rules} exceptions={workspace.exceptions} />
    </div>
  );
}
