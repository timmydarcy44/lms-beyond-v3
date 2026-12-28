"use client";

import { BP_ACTIVITIES, type BpActivity } from "@/lib/business-plan/types";
import { RevenusShell } from "@/components/control/revenus/revenus-shell";
import { BalanceCard } from "@/components/control/revenus/BalanceCard";
import { ActivitySplit } from "@/components/control/revenus/ActivitySplit";
import { TreasuryAlert } from "@/components/control/revenus/TreasuryAlert";
import { RevenueChart } from "@/components/control/revenus/RevenueChart";
import { MonthObjectivesStrip } from "@/components/control/revenus/MonthObjectivesStrip";
import { useBusinessPlan } from "@/components/control/business-plan/use-business-plan";

export function RevenusSynthese() {
  const { board, error } = useBusinessPlan();
  if (!board?.plan || !board.exercice) {
    return <p className="px-6 py-8 text-sm text-[#8F98B8]">{error || "Chargement du business plan…"}</p>;
  }
  const { plan, realized, exercices, canEdit } = board;
  const facture = Object.fromEntries(
    BP_ACTIVITIES.map((activity) => [
      activity,
      Object.values(realized?.caByMonth ?? {}).reduce((sum, row) => sum + row[activity], 0),
    ]),
  ) as Record<BpActivity, number>;
  const billedTotal = Object.values(realized?.caByMonth ?? {}).reduce((sum, row) => sum + row.total, 0);

  return (
    <RevenusShell exercices={exercices} exerciceId={board.exercice.id} canEdit={canEdit}>
      {error ? <p className="text-sm text-[#FF6B7D]">{error}</p> : null}
      <BalanceCard
        startsOn={board.exercice.starts_on}
        endsOn={board.exercice.ends_on}
        caObjectif={plan.caTotal}
        caFacture={billedTotal}
        result={plan.resultTotal}
        openingCash={plan.openingCash}
        cashTotal={plan.cashTotal}
        breakEven={plan.breakEven}
        admitted={realized?.admittedTotal ?? 0}
        admittedTarget={plan.admissionsTarget}
        admittedNames={realized?.admittedNames ?? []}
      />
      <MonthObjectivesStrip
        months={plan.months}
        objectifs={plan.slices.map((slice) => slice.ca.total)}
        realises={plan.months.map((month) => realized?.caByMonth[month]?.total ?? 0)}
      />
      <ActivitySplit objectif={plan.caByActivity} facture={facture} />
      <TreasuryAlert months={plan.negativeCashMonths} exerciceId={board.exercice.id} />
      <RevenueChart
        months={plan.months}
        objectif={plan.slices.map((slice) => slice.ca.total)}
        realise={plan.months.map((month) => realized?.caByMonth[month]?.total ?? 0)}
        breakEven={plan.breakEven}
      />
    </RevenusShell>
  );
}
