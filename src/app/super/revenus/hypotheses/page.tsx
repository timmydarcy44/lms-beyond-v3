import { Suspense } from "react";
import { BpHypotheses } from "@/components/control/business-plan/bp-hypotheses";

export const dynamic = "force-dynamic";

export default function RevenusHypothesesPage() {
  return (
    <Suspense fallback={<p className="px-6 py-8 text-sm text-[#8F98B8]">Chargement…</p>}>
      <BpHypotheses />
    </Suspense>
  );
}
