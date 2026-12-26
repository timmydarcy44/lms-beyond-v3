import { Suspense } from "react";
import { requireCarePage } from "@/lib/expert/care-page";
import { CarePrestationsBoard } from "@/components/expert/care-prestations-board";

export const dynamic = "force-dynamic";

export default async function PraticienPrestationsPage() {
  await requireCarePage();
  return (
    <div className="px-4 py-6 md:px-8">
      <Suspense>
        <CarePrestationsBoard />
      </Suspense>
    </div>
  );
}
