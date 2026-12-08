import { RevenusView } from "@/components/expert/space/revenus-view";
import { hasActiveCare, loadExpertPoleState } from "@/lib/expert/poles";
import { monthKey } from "@/lib/expert/space-model";
import { loadExpertRevenueExtras, loadExpertSpace } from "@/lib/expert/space-server";

export const dynamic = "force-dynamic";

export default async function ExpertRevenusPage({
  searchParams,
}: {
  searchParams: Promise<{ m?: string; facture?: string }>;
}) {
  const params = await searchParams;
  const [space, extraLines, poles] = await Promise.all([
    loadExpertSpace(),
    loadExpertRevenueExtras(),
    loadExpertPoleState(),
  ]);
  return (
    <RevenusView
      missions={space.missions}
      extraLines={extraLines}
      month={params.m || monthKey(new Date())}
      invoiceId={params.facture}
      hasCare={hasActiveCare(poles.memberships)}
    />
  );
}
