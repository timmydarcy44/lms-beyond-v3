"use client";

import { useState } from "react";
import { formatEuro } from "@/lib/business-plan/compute";
import { VOLUME_INDICATORS } from "@/lib/business-plan/types";
import { BpShell } from "@/components/control/business-plan/bp-shell";
import { useBusinessPlan } from "@/components/control/business-plan/use-business-plan";

const VOLUME_ROWS = [
  { key: "businessFormations", label: "Formations Business" },
  { key: "schoolContractsStarted", label: "Contrats école démarrés" },
  { key: "licencesActiveClients", label: "Clients Beyond actifs" },
  { key: "careFormations", label: "Formations Care" },
  { key: "carePraticienParcours", label: "Parcours praticiens" },
  { key: "careSubscribers", label: "Praticiens abonnés" },
] as const;

export function BpPlanGrid() {
  const { board, error, save } = useBusinessPlan();
  const [mode, setMode] = useState<"objectif" | "realise" | "ecart">("objectif");
  if (!board?.plan || !board.exercice) {
    return <p className="px-6 py-8 text-sm text-[#8F98B8]">{error || "Chargement du plan…"}</p>;
  }
  const { plan, realized, canEdit } = board;
  const months = plan.months;

  function caValue(month: string, activity: "business" | "school" | "licences" | "care" | "total") {
    const slice = plan.slices.find((item) => item.month === month);
    const obj = activity === "total" ? slice?.ca.total ?? 0 : slice?.ca[activity] ?? 0;
    const real = activity === "total" ? realized?.caByMonth[month]?.total ?? 0 : realized?.caByMonth[month]?.[activity] ?? 0;
    if (mode === "realise") return real;
    if (mode === "ecart") return real - obj;
    return obj;
  }

  return (
    <BpShell exercices={board.exercices} exerciceId={board.exercice.id} canEdit={canEdit}>
      <div className="flex flex-wrap gap-1 rounded-full bg-[#0D1328] p-1 w-fit">
        {(["objectif", "realise", "ecart"] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            className="rounded-full px-3 py-1.5 text-sm font-semibold capitalize"
            style={{ background: mode === id ? "#fff" : "transparent", color: mode === id ? "#070C1C" : "#8F98B8" }}
          >
            {id === "realise" ? "Réalisé" : id === "ecart" ? "Écart" : "Objectif"}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-[#1E2747] bg-[#111831]">
        <table className="min-w-max text-sm">
          <thead>
            <tr className="text-[#8F98B8]">
              <th className="sticky left-0 z-10 bg-[#111831] px-3 py-2 text-left font-semibold">Poste</th>
              {months.map((month) => (
                <th key={month} className="px-2 py-2 font-semibold">
                  {month.slice(5)}/{month.slice(2, 4)}
                </th>
              ))}
              <th className="px-3 py-2 font-semibold">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="sticky left-0 bg-[#111831] px-3 py-2 font-extrabold text-[#C4BAFF]" colSpan={months.length + 2}>
                Volumes
              </td>
            </tr>
            {VOLUME_ROWS.map((row) => {
              const meta = VOLUME_INDICATORS[row.key];
              return (
                <tr key={row.key} className="border-t border-[#1E2747] text-[#EEF0F8]">
                  <td className="sticky left-0 bg-[#111831] px-3 py-1.5 whitespace-nowrap">{row.label}</td>
                  {months.map((month, index) => {
                    const value = plan.slices[index]?.volumes[row.key] ?? 0;
                    return (
                      <td key={month} className="px-1 py-1">
                        {mode === "objectif" && canEdit ? (
                          <input
                            className="w-16 rounded-lg border border-[#1E2747] bg-[#0D1328] px-1 py-1 text-center"
                            defaultValue={value}
                            onBlur={(event) => {
                              const next = Number(event.target.value);
                              if (!Number.isFinite(next) || next === value) return;
                              void save({ kind: "objective", month, activity: meta.activity, indicator: meta.indicator, value: next });
                            }}
                          />
                        ) : (
                          <span className="block text-center">{value}</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-3 py-1.5 text-center font-semibold">
                    {plan.slices.reduce((sum, slice) => sum + slice.volumes[row.key], 0)}
                  </td>
                </tr>
              );
            })}
            <tr>
              <td className="sticky left-0 bg-[#111831] px-3 py-2 font-extrabold text-[#C4BAFF]" colSpan={months.length + 2}>
                Chiffre d’affaires facturé
              </td>
            </tr>
            {(["business", "school", "licences", "care", "total"] as const).map((activity) => (
              <tr key={activity} className="border-t border-[#1E2747] text-[#EEF0F8]">
                <td className="sticky left-0 bg-[#111831] px-3 py-1.5 capitalize">{activity === "total" ? "Total" : activity}</td>
                {months.map((month) => (
                  <td key={month} className="px-2 py-1.5 text-right whitespace-nowrap">
                    {formatEuro(caValue(month, activity))}
                  </td>
                ))}
                <td className="px-3 py-1.5 text-right font-semibold">
                  {formatEuro(months.reduce((sum, month) => sum + caValue(month, activity), 0))}
                </td>
              </tr>
            ))}
            <tr>
              <td className="sticky left-0 bg-[#111831] px-3 py-2 font-extrabold text-[#C4BAFF]" colSpan={months.length + 2}>
                Charges variables
              </td>
            </tr>
            {(["business", "school", "total"] as const).map((key) => (
              <tr key={key} className="border-t border-[#1E2747] text-[#EEF0F8]">
                <td className="sticky left-0 bg-[#111831] px-3 py-1.5">{key === "total" ? "Total" : key === "business" ? "Business" : "Intervenants School"}</td>
                {plan.slices.map((slice) => (
                  <td key={slice.month} className="px-2 py-1.5 text-right whitespace-nowrap">
                    {formatEuro(slice.variable[key])}
                  </td>
                ))}
                <td className="px-3 py-1.5 text-right font-semibold">
                  {formatEuro(plan.slices.reduce((sum, slice) => sum + slice.variable[key], 0))}
                </td>
              </tr>
            ))}
            <tr>
              <td className="sticky left-0 bg-[#111831] px-3 py-2 font-extrabold text-[#C4BAFF]" colSpan={months.length + 2}>
                Charges fixes
              </td>
            </tr>
            {board.charges.map((charge) => (
              <tr key={charge.id ?? charge.label} className="border-t border-[#1E2747] text-[#EEF0F8]">
                <td className="sticky left-0 bg-[#111831] px-3 py-1.5 whitespace-nowrap">
                  {charge.label}
                  {charge.status === "estimation" ? (
                    <span className="ml-2 rounded-full bg-[#F2CF6B22] px-2 py-0.5 text-[10px] text-[#F2CF6B]">Estimation</span>
                  ) : null}
                </td>
                {months.map((month) => {
                  const amount =
                    charge.periodicity === "mensuelle"
                      ? charge.amount
                      : charge.periodicity === "annuelle"
                        ? charge.amount / months.length
                        : charge.month === month
                          ? charge.amount
                          : 0;
                  return (
                    <td key={month} className="px-1 py-1">
                      {mode === "objectif" && canEdit && charge.periodicity === "mensuelle" ? (
                        <input
                          className="w-20 rounded-lg border border-[#1E2747] bg-[#0D1328] px-1 py-1 text-right"
                          defaultValue={charge.amount}
                          onBlur={(event) => {
                            const next = Number(event.target.value);
                            if (!Number.isFinite(next) || next === charge.amount) return;
                            void save({ kind: "charge", id: charge.id, amount: next });
                          }}
                        />
                      ) : (
                        <span className="block text-right">{amount ? formatEuro(amount) : "—"}</span>
                      )}
                    </td>
                  );
                })}
                <td className="px-3 py-1.5 text-right">
                  {formatEuro(
                    months.reduce((sum, month) => {
                      if (charge.periodicity === "mensuelle") return sum + charge.amount;
                      if (charge.periodicity === "annuelle") return sum + charge.amount / months.length;
                      return sum + (charge.month === month ? charge.amount : 0);
                    }, 0),
                  )}
                </td>
              </tr>
            ))}
            <tr className="border-t border-[#1E2747] text-[#EEF0F8]">
              <td className="sticky left-0 bg-[#111831] px-3 py-2 font-extrabold">Résultat</td>
              {plan.slices.map((slice) => (
                <td key={slice.month} className="px-2 py-2 text-right" style={{ color: slice.result < 0 ? "#FF6B7D" : "#6BE39B" }}>
                  {formatEuro(slice.result)}
                </td>
              ))}
              <td className="px-3 py-2 text-right font-extrabold">{formatEuro(plan.resultTotal)}</td>
            </tr>
            <tr className="border-t border-[#1E2747] text-[#EEF0F8]">
              <td className="sticky left-0 bg-[#111831] px-3 py-2 font-extrabold">Résultat cumulé</td>
              {plan.slices.map((slice) => (
                <td key={slice.month} className="px-2 py-2 text-right">
                  {formatEuro(slice.resultCumul)}
                </td>
              ))}
              <td className="px-3 py-2 text-right font-extrabold">{formatEuro(plan.resultTotal)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </BpShell>
  );
}
