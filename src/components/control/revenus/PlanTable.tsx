"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { fixedChargeForMonth, formatEuro } from "@/lib/business-plan/compute";
import { formatMonthAxis } from "@/lib/business-plan/labels";
import { agendaTodayKey } from "@/lib/control/agenda/dates";
import { VOLUME_INDICATORS } from "@/lib/business-plan/types";
import type { BpCharge, BpComputed } from "@/lib/business-plan/types";
import type { BpRealized } from "@/lib/business-plan/realized";
import { PlanGroupRow } from "@/components/control/revenus/PlanGroupRow";

const VOLUME_ROWS = [
  { key: "businessFormations", label: "Formations Business" },
  { key: "schoolContractsStarted", label: "Contrats école démarrés" },
  { key: "licencesActiveClients", label: "Clients Beyond actifs" },
  { key: "careFormations", label: "Formations Care" },
  { key: "carePraticienParcours", label: "Parcours praticiens" },
  { key: "careSubscribers", label: "Praticiens abonnés" },
] as const;

const GROUPS_KEY = "byound-revenus-groups";

function CellInput({
  value,
  disabled,
  onSave,
}: {
  value: number;
  disabled: boolean;
  onSave: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => {
    setDraft(String(value));
  }, [value]);
  if (disabled) {
    return <span className={value === 0 ? "text-[#8F98B8]" : ""}>{value === 0 ? "—" : value}</span>;
  }
  return (
    <input
      className="w-[88px] rounded-lg bg-[#FFFFFF08] px-1 py-1 text-center outline-none focus:ring-2 focus:ring-[#6E5BFF]"
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        const next = Number(draft);
        if (!Number.isFinite(next) || next === value) return;
        onSave(next);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") (event.target as HTMLInputElement).blur();
      }}
    />
  );
}

export function PlanTable({
  plan,
  charges,
  realized,
  canEdit,
  onSave,
}: {
  plan: BpComputed;
  charges: BpCharge[];
  realized: BpRealized | null;
  canEdit: boolean;
  onSave: (body: Record<string, unknown>) => Promise<void> | void;
}) {
  const search = useSearchParams();
  const highlight = (search.get("hl") ?? "").split(",").filter(Boolean);
  const [mode, setMode] = useState<"objectif" | "realise" | "ecart">("objectif");
  const [open, setOpen] = useState({ volumes: true, ca: true, variable: false, fixed: false });

  useEffect(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem(GROUPS_KEY) || "null") as typeof open | null;
      if (stored) setOpen((prev) => ({ ...prev, ...stored }));
    } catch {
      /* ignore */
    }
  }, []);

  function toggle(key: keyof typeof open) {
    setOpen((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      window.localStorage.setItem(GROUPS_KEY, JSON.stringify(next));
      return next;
    });
  }

  const months = plan.months;
  const currentMonth = agendaTodayKey().slice(0, 7);
  const monthlyObjectif = plan.slices.map((slice) => slice.ca.total);
  const fixedCharges = charges.filter((charge) => charge.category === "fixe");

  function caValue(month: string, activity: "business" | "school" | "licences" | "care" | "total") {
    const slice = plan.slices.find((item) => item.month === month);
    const obj = activity === "total" ? slice?.ca.total ?? 0 : slice?.ca[activity] ?? 0;
    const real = activity === "total" ? realized?.caByMonth[month]?.total ?? 0 : realized?.caByMonth[month]?.[activity] ?? 0;
    if (mode === "realise") return real;
    if (mode === "ecart") return real - obj;
    return obj;
  }

  const caTotals = useMemo(
    () => ({
      business: months.map((month) => caValue(month, "business")),
      school: months.map((month) => caValue(month, "school")),
      licences: months.map((month) => caValue(month, "licences")),
      care: months.map((month) => caValue(month, "care")),
      total: months.map((month) => caValue(month, "total")),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, months, plan, realized],
  );

  function exportCsv() {
    const lines = [
      ["Poste", ...months, "Total"].join(";"),
      ...VOLUME_ROWS.map((row) => {
        const values = plan.slices.map((slice) => slice.volumes[row.key]);
        return [row.label, ...values, values.reduce((sum, value) => sum + value, 0)].join(";");
      }),
      ["CA total", ...caTotals.total, caTotals.total.reduce((sum, value) => sum + value, 0)].join(";"),
      ["Résultat", ...plan.slices.map((slice) => slice.result), plan.resultTotal].join(";"),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "revenus-plan-mensuel.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const editable = mode === "objectif" && canEdit;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1 rounded-full bg-[#0D1328] p-1">
            {(["objectif", "realise", "ecart"] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className="rounded-full px-3 py-1.5 text-sm font-semibold"
                style={{ background: mode === id ? "#fff" : "transparent", color: mode === id ? "#070C1C" : "#8F98B8" }}
              >
                {id === "realise" ? "Réalisé" : id === "ecart" ? "Écart" : "Objectif"}
              </button>
            ))}
          </div>
          <span className="flex items-center gap-3 text-[12px] text-[#8F98B8]">
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F2CF6B]" /> Estimation
            </span>
            <span className="flex items-center gap-1">
              <span className="h-3 w-5 rounded bg-[#FFFFFF14]" /> Modifiable
            </span>
          </span>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportCsv} className="rounded-full border border-[#1E2747] px-3 py-1.5 text-sm text-[#EEF0F8]">
            ⇩ Export
          </button>
          <button
            type="button"
            onClick={() => {
              const next = { volumes: true, ca: true, variable: true, fixed: true };
              setOpen(next);
              window.localStorage.setItem(GROUPS_KEY, JSON.stringify(next));
            }}
            className="rounded-full border border-[#1E2747] px-3 py-1.5 text-sm text-[#EEF0F8]"
          >
            Tout déplier
          </button>
        </div>
      </div>
      <div className="relative overflow-x-auto rounded-[28px] border border-[#1E2747] bg-[#111831]">
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#111831]" />
        <table className="min-w-max text-sm">
          <thead>
            <tr className="text-[#8F98B8]">
              <th className="sticky left-0 z-10 w-[226px] bg-[#111831] px-3 py-3 text-left font-semibold">Poste</th>
              {months.map((month, index) => (
                <th
                  key={month}
                  className="w-[108px] whitespace-nowrap px-2 py-3 font-semibold"
                  style={{ background: month === currentMonth ? "#6E5BFF14" : undefined }}
                >
                  <div>{formatMonthAxis(month).replace(".", "")}/{month.slice(2, 4)}</div>
                  <div className="mt-1 text-[10px] font-medium normal-case tracking-normal text-[#C4BAFF]">Objectif ce mois-ci</div>
                  <div className="text-[12px] font-extrabold text-[#EEF0F8]">{formatEuro(monthlyObjectif[index] ?? 0)}</div>
                </th>
              ))}
              <th className="whitespace-nowrap px-3 py-3 font-semibold">Total</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-[#1E2747] bg-[#161D3A] text-[#EEF0F8]">
              <td className="sticky left-0 z-10 bg-[#161D3A] px-3 py-2 font-extrabold">Objectif ce mois-ci</td>
              {months.map((month, index) => (
                <td
                  key={month}
                  className="w-[108px] whitespace-nowrap px-2 py-2 text-right text-sm font-extrabold text-[#C4BAFF]"
                  style={{ background: month === currentMonth || highlight.includes(month) ? "#6E5BFF14" : undefined }}
                >
                  {formatEuro(monthlyObjectif[index] ?? 0)}
                </td>
              ))}
              <td className="whitespace-nowrap px-3 py-2 text-right font-extrabold">{formatEuro(plan.caTotal)}</td>
            </tr>
            <PlanGroupRow
              title="Volumes"
              count={VOLUME_ROWS.length}
              color="#8F98B8"
              icon="#"
              open={open.volumes}
              onToggle={() => toggle("volumes")}
              months={months}
              highlight={highlight}
              totals={months.map((_, index) => VOLUME_ROWS.reduce((sum, row) => sum + (plan.slices[index]?.volumes[row.key] ?? 0), 0))}
            >
              {VOLUME_ROWS.map((row) => {
                const meta = VOLUME_INDICATORS[row.key];
                const values = plan.slices.map((slice) => slice.volumes[row.key]);
                return (
                  <tr key={row.key} className="h-10 border-t border-[#1E2747] text-[#EEF0F8]">
                    <td className="sticky left-0 z-10 bg-[#111831] px-3 whitespace-nowrap">{row.label}</td>
                    {months.map((month, index) => (
                      <td key={month} className="w-[100px] whitespace-nowrap px-1 text-center" style={{ background: highlight.includes(month) ? "#FF6B7D14" : undefined }}>
                        <CellInput
                          value={values[index] ?? 0}
                          disabled={!editable}
                          onSave={(next) => void onSave({ kind: "objective", month, activity: meta.activity, indicator: meta.indicator, value: next })}
                        />
                      </td>
                    ))}
                    <td className="px-3 text-center font-semibold">{values.reduce((sum, value) => sum + value, 0)}</td>
                  </tr>
                );
              })}
            </PlanGroupRow>
            <PlanGroupRow
              title="Chiffre d’affaires"
              count={4}
              color="#6BE39B"
              icon="€"
              open={open.ca}
              onToggle={() => toggle("ca")}
              months={months}
              highlight={highlight}
              totals={caTotals.total}
            >
              {(["business", "school", "licences", "care"] as const).map((activity) => (
                <tr key={activity} className="h-10 border-t border-[#1E2747] text-[#EEF0F8]">
                  <td className="sticky left-0 z-10 bg-[#111831] px-3 capitalize">{activity}</td>
                  {months.map((month, index) => {
                    const value = caTotals[activity][index] ?? 0;
                    const favorable = mode !== "ecart" || value >= 0;
                    return (
                      <td key={month} className="w-[100px] whitespace-nowrap px-2 text-right" style={{ color: mode === "ecart" ? (favorable ? "#6BE39B" : "#FF6B7D") : undefined, background: highlight.includes(month) ? "#FF6B7D14" : undefined }}>
                        {value === 0 ? <span className="text-[#8F98B8]">—</span> : formatEuro(value)}
                      </td>
                    );
                  })}
                  <td className="px-3 text-right font-semibold">{formatEuro(caTotals[activity].reduce((sum, value) => sum + value, 0))}</td>
                </tr>
              ))}
            </PlanGroupRow>
            <PlanGroupRow
              title="Charges variables"
              count={2}
              color="#F2CF6B"
              icon="%"
              open={open.variable}
              onToggle={() => toggle("variable")}
              months={months}
              highlight={highlight}
              totals={plan.slices.map((slice) => slice.variable.total)}
            >
              {(["business", "school"] as const).map((key) => (
                <tr key={key} className="h-10 border-t border-[#1E2747] text-[#EEF0F8]">
                  <td className="sticky left-0 z-10 bg-[#111831] px-3">{key === "business" ? "Business" : "Intervenants School"}</td>
                  {plan.slices.map((slice) => (
                    <td key={slice.month} className="w-[100px] whitespace-nowrap px-2 text-right" style={{ background: highlight.includes(slice.month) ? "#FF6B7D14" : undefined }}>
                      {formatEuro(slice.variable[key])}
                    </td>
                  ))}
                  <td className="px-3 text-right">{formatEuro(plan.slices.reduce((sum, slice) => sum + slice.variable[key], 0))}</td>
                </tr>
              ))}
            </PlanGroupRow>
            <PlanGroupRow
              title="Charges fixes"
              count={fixedCharges.length}
              color="#FF6B7D"
              icon="▣"
              open={open.fixed}
              onToggle={() => toggle("fixed")}
              months={months}
              highlight={highlight}
              totals={plan.slices.map((slice) => slice.fixed)}
            >
              {fixedCharges.map((charge) => (
                <tr key={charge.id ?? charge.label} className="h-10 border-t border-[#1E2747] text-[#EEF0F8]">
                  <td className="sticky left-0 z-10 bg-[#111831] px-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2">
                      {charge.label}
                      {charge.status === "estimation" ? (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#F2CF6B]" title="Estimation" />
                      ) : null}
                    </span>
                  </td>
                  {months.map((month) => {
                    const amount = fixedChargeForMonth(charge, month, months.length);
                    return (
                      <td key={month} className="w-[100px] whitespace-nowrap px-1 text-right" style={{ background: highlight.includes(month) ? "#FF6B7D14" : undefined }}>
                        {editable && charge.periodicity === "mensuelle" ? (
                          <CellInput value={charge.amount} disabled={false} onSave={(next) => void onSave({ kind: "charge", id: charge.id, amount: next })} />
                        ) : amount === 0 ? (
                          <span className="text-[#8F98B8]">—</span>
                        ) : (
                          formatEuro(amount)
                        )}
                      </td>
                    );
                  })}
                  <td className="px-3 text-right">
                    {formatEuro(months.reduce((sum, month) => sum + fixedChargeForMonth(charge, month, months.length), 0))}
                  </td>
                </tr>
              ))}
            </PlanGroupRow>
            <tr className="h-[54px] border-t border-[#1E2747] bg-[#161D3A] text-[#EEF0F8]">
              <td className="sticky left-0 z-10 bg-[#161D3A] px-3 font-extrabold">Résultat du mois</td>
              {plan.slices.map((slice) => (
                <td key={slice.month} className="w-[100px] whitespace-nowrap px-2 text-center" style={{ background: highlight.includes(slice.month) ? "#FF6B7D14" : undefined }}>
                  <span className={`rounded-full px-2 py-1 text-[12px] font-bold ${slice.result >= 0 ? "bg-[#6BE39B22] text-[#6BE39B]" : "bg-[#FF6B7D22] text-[#FF6B7D]"}`}>
                    {formatEuro(slice.result)}
                  </span>
                </td>
              ))}
              <td className="px-3 text-right font-extrabold">{formatEuro(plan.resultTotal)}</td>
            </tr>
            <tr className="h-10 border-t border-[#1E2747] text-[#8F98B8]">
              <td className="sticky left-0 z-10 bg-[#111831] px-3">Résultat cumulé</td>
              {plan.slices.map((slice) => (
                <td key={slice.month} className="w-[100px] whitespace-nowrap px-2 text-right">
                  {formatEuro(slice.resultCumul)}
                </td>
              ))}
              <td className="px-3 text-right">{formatEuro(plan.resultTotal)}</td>
            </tr>
            <tr className="h-10 border-t border-[#1E2747] text-[#F2CF6B]">
              <td className="sticky left-0 z-10 bg-[#111831] px-3">Trésorerie ({formatEuro(plan.openingCash)} au départ)</td>
              {plan.slices.map((slice) => (
                <td key={slice.month} className="w-[100px] whitespace-nowrap px-2 text-right">
                  {formatEuro(slice.cash)}
                </td>
              ))}
              <td className="px-3 text-right">{formatEuro(plan.cashTotal)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
