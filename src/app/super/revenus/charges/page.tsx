import { Suspense } from "react";
import { RevenusCharges } from "@/components/control/revenus/revenus-charges";

export const dynamic = "force-dynamic";

export default function RevenusChargesPage() {
  return (
    <Suspense fallback={<p className="px-6 py-8 text-sm text-[#8F98B8]">Chargement…</p>}>
      <RevenusCharges />
    </Suspense>
  );
}
