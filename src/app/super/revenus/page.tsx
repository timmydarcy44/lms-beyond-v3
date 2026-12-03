import { Suspense } from "react";
import { RevenusSynthese } from "@/components/control/revenus/revenus-synthese";

export const dynamic = "force-dynamic";

export default function RevenusPage() {
  return (
    <Suspense fallback={<p className="px-6 py-8 text-sm text-[#8F98B8]">Chargement…</p>}>
      <RevenusSynthese />
    </Suspense>
  );
}
