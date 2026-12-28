"use client";

import { BP_ACTIVITIES, type BpActivity } from "@/lib/business-plan/types";
import { RevenusShell } from "@/components/control/revenus/revenus-shell";
import { BalanceCard } from "@/components/control/revenus/BalanceCard";
import { ActivitySplit } from "@/components/control/revenus/ActivitySplit";
import { TreasuryAlert } from "@/components/control/revenus/TreasuryAlert";
import { RevenueChart } from "@/components/control/revenus/RevenueChart";
import { MonthObjectivesStrip } from "@/components/control/revenus/MonthObjectivesStrip";
import { useBusinessPlan } from "@/components/control/business-plan/use-business-plan";
import type { BpActivityMonth } from "@/lib/business-plan/realized";

function sumActivity(series: Record<string, BpActivityMonth> | undefined) {
  const empty = Object.fromEntries(BP_ACTIVITIES.map((activity) => [activity, 0])) as Record<BpActivity, number>;
  if (!series) return { ...empty, total: 0 };
  return Object.values(series).reduce(
    (acc, row) => {
      for (const activity of BP_ACTIVITIES) acc[activity] += row[activity];
      acc.total += row.total;
      return acc;
    },
    { ...empty, total: 0 },
  );
}

export function RevenusSynthese() {
  const { board, error } = useBusinessPlan();
  if (!board?.plan || !board.exercice) {
    return <p className="px-6 py-8 text-sm text-[#8F98B8]">{error || "Chargement du business plan…"}</p>;
  }
  const { plan, realized, exercices, canEdit } = board;
  const convention = sumActivity(realized?.conventionByMonth);
  const facture = sumActivity(realized?.invoicedByMonth ?? realized?.caByMonth);
  const encaisse = sumActivity(realized?.collectedByMonth);

  return (
    <RevenusShell exercices={exercices} exerciceId={board.exercice.id} canEdit={canEdit}>
      {error ? <p className="text-sm text-[#FF6B7D]">{error}</p> : null}
      <BalanceCard
        startsOn={board.exercice.starts_on}
        endsOn={board.exercice.ends_on}
        caObjectif={plan.caTotal}
        caConvention={convention.total}
        caFacture={facture.total}
        caEncaisse={encaisse.total}
        result={plan.resultTotal}
        openingCash={plan.openingCash}
        cashTotal={plan.cashTotal}
        breakEven={plan.breakEven}
        admitted={realized?.admittedTotal ?? 0}
        admittedTarget={plan.admissionsTarget}
        admittedNames={realized?.admittedNames ?? []}
        opcoDelayDays={plan.opcoPaymentDelayDays}
      />
      <MonthObjectivesStrip
        months={plan.months}
        objectifs={plan.slices.map((slice) => slice.ca.total)}
        conventions={plan.months.map((month) => realized?.conventionByMonth[month]?.total ?? 0)}
        factures={plan.months.map((month) => realized?.invoicedByMonth[month]?.total ?? realized?.caByMonth[month]?.total ?? 0)}
        encaisses={plan.months.map((month) => realized?.collectedByMonth[month]?.total ?? 0)}
      />
      <ActivitySplit objectif={plan.caByActivity} convention={convention} facture={facture} encaisse={encaisse} />
      <TreasuryAlert months={plan.negativeCashMonths} exerciceId={board.exercice.id} />
      <RevenueChart
        months={plan.months}
        objectif={plan.slices.map((slice) => slice.ca.total)}
        convention={plan.months.map((month) => realized?.conventionByMonth[month]?.total ?? 0)}
        facture={plan.months.map((month) => realized?.invoicedByMonth[month]?.total ?? 0)}
        encaisse={plan.months.map((month) => realized?.collectedByMonth[month]?.total ?? 0)}
        breakEven={plan.breakEven}
      />
    </RevenusShell>
  );
}
