import { Suspense } from "react";
import { BpEcole } from "@/components/control/business-plan/bp-ecole";

export const dynamic = "force-dynamic";

export default function RevenusEcolePage() {
  return (
    <Suspense fallback={<p className="px-6 py-8 text-sm text-[#8F98B8]">Chargement…</p>}>
      <BpEcole />
    </Suspense>
  );
}
