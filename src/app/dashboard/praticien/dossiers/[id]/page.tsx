import { Suspense } from "react";
import { requireCarePage } from "@/lib/expert/care-page";
import { CareClientFiche } from "@/components/expert/care-client-fiche";

export const dynamic = "force-dynamic";

export default async function PraticienClientPage({ params }: { params: Promise<{ id: string }> }) {
  await requireCarePage();
  const { id } = await params;
  return (
    <Suspense fallback={<div className="px-4 py-10 text-sm text-[#A79AA3]">Chargement de la fiche…</div>}>
      <CareClientFiche clientId={id} />
    </Suspense>
  );
}
