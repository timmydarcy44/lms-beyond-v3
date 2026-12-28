"use client";

import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatEuro, formatPct } from "@/lib/business-plan/compute";
import { BP_ACTIVITY_LABELS, type BpActivity } from "@/lib/business-plan/types";
import { BpShell } from "@/components/control/business-plan/bp-shell";
import { useBusinessPlan } from "@/components/control/business-plan/use-business-plan";

function Card({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-[#1E2747] bg-[#111831] p-4">
      <p className="text-[12px] font-semibold uppercase tracking-wide text-[#8F98B8]">{label}</p>
      <p className="mt-2 text-2xl font-extrabold text-[#EEF0F8]">{value}</p>
      {hint ? <p className="mt-1 text-sm text-[#8F98B8]">{hint}</p> : null}
    </div>
  );
}

export function BpSummary() {
  const { board, error } = useBusinessPlan();
  if (!board?.plan || !board.exercice) {
    return <p className="px-6 py-8 text-sm text-[#8F98B8]">{error || "Chargement du business plan…"}</p>;
  }
  const { plan, realized, exercices, canEdit } = board;
  const billed = Object.values(realized?.invoicedByMonth ?? realized?.caByMonth ?? {}).reduce((sum, row) => sum + row.total, 0);
  const signed = Object.values(realized?.conventionByMonth ?? {}).reduce((sum, row) => sum + row.total, 0);
  const collected = Object.values(realized?.collectedByMonth ?? {}).reduce((sum, row) => sum + row.total, 0);
  const billedPct = plan.caTotal ? Math.round((billed / plan.caTotal) * 100) : 0;
  const chart = plan.slices.map((slice) => {
    const real = realized?.caByMonth[slice.month]?.total ?? 0;
    return {
      month: slice.month.slice(5),
      objectif: slice.ca.total,
      realise: real,
    };
  });
  let objCumul = 0;
  let realCumul = 0;
  const chartCumul = chart.map((row) => {
    objCumul += row.objectif;
    realCumul += row.realise;
    return { ...row, objectifCumul: objCumul, realiseCumul: realCumul };
  });

  return (
    <BpShell exercices={exercices} exerciceId={board.exercice.id} canEdit={canEdit}>
      {error ? <p className="text-sm text-[#FF6B7D]">{error}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card label="Objectif conventionné" value={formatEuro(plan.caTotal)} />
        <Card label="Conventions signées" value={formatEuro(signed)} hint="Factures à suivre, pas encore acquittées" />
        <Card label="CA facturé à date" value={formatEuro(billed)} hint={`${formatPct(billedPct)} de l’objectif`} />
        <Card label="Encaissé" value={formatEuro(collected)} hint={`OPCO jusqu’à ${plan.opcoPaymentDelayDays ?? 90} j`} />
        <Card label="Résultat prévisionnel" value={formatEuro(plan.resultTotal)} />
        <Card label="Seuil de rentabilité" value={plan.breakEven == null ? "—" : formatEuro(plan.breakEven)} />
        <Card
          label="Apprenants admis"
          value={`${realized?.admittedTotal ?? 0} / ${plan.admissionsTarget}`}
        />
      </div>
      <div className="overflow-x-auto rounded-2xl border border-[#1E2747] bg-[#111831]">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-left text-[#8F98B8]">
              <th className="px-4 py-3 font-semibold">Activité</th>
              <th className="px-4 py-3 font-semibold">CA objectif</th>
              <th className="px-4 py-3 font-semibold">CA facturé</th>
              <th className="px-4 py-3 font-semibold">Part</th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(BP_ACTIVITY_LABELS) as BpActivity[]).map((activity) => {
              const objectif = plan.caByActivity[activity];
              const facture = Object.values(realized?.caByMonth ?? {}).reduce((sum, row) => sum + row[activity], 0);
              return (
                <tr key={activity} className="border-t border-[#1E2747] text-[#EEF0F8]">
                  <td className="px-4 py-3">{BP_ACTIVITY_LABELS[activity]}</td>
                  <td className="px-4 py-3">{formatEuro(objectif)}</td>
                  <td className="px-4 py-3">{formatEuro(facture)}</td>
                  <td className="px-4 py-3">{plan.caTotal ? formatPct((objectif / plan.caTotal) * 100) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {plan.negativeResultMonths.length ? (
        <p className="rounded-xl border border-[#FF6B7D55] bg-[#FF6B7D14] px-4 py-3 text-sm text-[#FF6B7D]">
          Trésorerie : résultat prévisionnel négatif en {plan.negativeResultMonths.join(", ")}.
        </p>
      ) : null}
      <div className="h-80 rounded-2xl border border-[#1E2747] bg-[#111831] p-4">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartCumul}>
            <CartesianGrid stroke="#1E2747" />
            <XAxis dataKey="month" stroke="#8F98B8" />
            <YAxis stroke="#8F98B8" />
            <Tooltip formatter={(value) => formatEuro(Number(value ?? 0))} />
            <Legend />
            <Bar dataKey="objectif" name="Objectif" fill="#6E5BFF" />
            <Bar dataKey="realise" name="Réalisé" fill="#3FD0B8" />
            <Line dataKey="objectifCumul" name="Cumul objectif" stroke="#C4BAFF" />
            <Line dataKey="realiseCumul" name="Cumul réalisé" stroke="#5EDCC3" />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </BpShell>
  );
}
