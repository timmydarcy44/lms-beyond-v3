import { CareBookingsBoard } from "@/components/expert/care-bookings-board";
import { loadCareExpertWorkspace } from "@/lib/care/expert-workspace";

export const dynamic = "force-dynamic";

export default async function PraticienRendezVousPage() {
  const workspace = await loadCareExpertWorkspace();
  return (
    <div className="px-4 py-6 md:px-8">
      <CareBookingsBoard bookings={workspace.bookings} />
    </div>
  );
}
