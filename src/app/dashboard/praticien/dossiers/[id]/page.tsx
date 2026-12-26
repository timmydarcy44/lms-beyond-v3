import { requireCarePage } from "@/lib/expert/care-page";
import { CareClientFiche } from "@/components/expert/care-client-fiche";

export const dynamic = "force-dynamic";

export default async function PraticienClientPage({ params }: { params: Promise<{ id: string }> }) {
  await requireCarePage();
  const { id } = await params;
  return (
    <div className="px-4 py-6 md:px-8">
      <CareClientFiche clientId={id} />
    </div>
  );
}
