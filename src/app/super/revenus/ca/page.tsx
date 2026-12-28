import { Suspense } from "react";
import { RevenusCa } from "@/components/control/revenus/revenus-ca";

export const dynamic = "force-dynamic";

export default function RevenusCaPage() {
  return (
    <Suspense fallback={<p className="px-6 py-8 text-sm text-[#8F98B8]">Chargement…</p>}>
      <RevenusCa />
    </Suspense>
  );
}
