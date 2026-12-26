import { requireCarePage } from "@/lib/expert/care-page";
import { CareCrmBoard } from "@/components/expert/care-crm-board";

export const dynamic = "force-dynamic";

export default async function PraticienTestsPage() {
  await requireCarePage();
  return (
    <div className="px-4 py-6 md:px-8">
      <CareCrmBoard mode="tests" />
    </div>
  );
}
