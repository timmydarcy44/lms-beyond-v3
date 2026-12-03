import { Suspense } from "react";
import { RevenusPlan } from "@/components/control/revenus/revenus-plan";

export const dynamic = "force-dynamic";

export default function RevenusPlanPage() {
  return (
    <Suspense fallback={<p className="px-6 py-8 text-sm text-[#8F98B8]">Chargement…</p>}>
      <RevenusPlan />
    </Suspense>
  );
}
