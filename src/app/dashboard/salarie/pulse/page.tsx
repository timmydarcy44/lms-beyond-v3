import { Suspense } from "react";
import { SalariePulsePage } from "@/components/pulse/salarie-pulse-page";

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <Suspense fallback={<div className="p-10 text-white/50">Chargement…</div>}>
      <SalariePulsePage />
    </Suspense>
  );
}
