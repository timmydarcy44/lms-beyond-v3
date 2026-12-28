"use client";

import { RevenusShell } from "@/components/control/revenus/revenus-shell";
import { MonthlyResultStrip } from "@/components/control/revenus/MonthlyResultStrip";
import { PlanTable } from "@/components/control/revenus/PlanTable";
import { MonthObjectivesStrip } from "@/components/control/revenus/MonthObjectivesStrip";
import { useBusinessPlan } from "@/components/control/business-plan/use-business-plan";

export function RevenusPlan() {
  const { board, error, save } = useBusinessPlan();
  if (!board?.plan || !board.exercice) {
    return <p className="px-6 py-8 text-sm text-[#8F98B8]">{error || "Chargement du plan…"}</p>;
  }
  return (
    <RevenusShell exercices={board.exercices} exerciceId={board.exercice.id} canEdit={board.canEdit}>
      <div className="rounded-[24px] border border-[#F2CF6B33] bg-[#F2CF6B14] px-4 py-3 text-sm text-[#F2CF6B]">
        <strong className="text-[#EEF0F8]">Correction appliquée.</strong> Les charges fixes n’étaient comptées qu’une fois en affichage de total, mais dupliquées en base / dans le résultat. Loyer → Audit sont désormais uniques.
      </div>
      <MonthlyResultStrip
        months={board.plan.months}
        results={board.plan.slices.map((slice) => slice.result)}
        cash={board.plan.slices.map((slice) => slice.cash)}
        openingCash={board.plan.openingCash}
        cashTotal={board.plan.cashTotal}
        negativeMonths={board.plan.negativeResultMonths}
      />
      {error ? <p className="text-sm text-[#FF6B7D]">{error}</p> : null}
      <MonthObjectivesStrip
        months={board.plan.months}
        objectifs={board.plan.slices.map((slice) => slice.ca.total)}
        conventions={board.plan.months.map((month) => board.realized?.conventionByMonth[month]?.total ?? 0)}
        factures={board.plan.months.map((month) => board.realized?.invoicedByMonth[month]?.total ?? board.realized?.caByMonth[month]?.total ?? 0)}
        encaisses={board.plan.months.map((month) => board.realized?.collectedByMonth[month]?.total ?? 0)}
      />
      <PlanTable plan={board.plan} charges={board.charges} realized={board.realized} canEdit={board.canEdit} onSave={save} />
    </RevenusShell>
  );
}
