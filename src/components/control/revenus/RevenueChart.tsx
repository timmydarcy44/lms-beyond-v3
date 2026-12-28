"use client";

import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatEuro } from "@/lib/business-plan/compute";
import { formatMonthAxis, peakMonthsCaption } from "@/lib/business-plan/labels";

export function RevenueChart({
  months,
  objectif,
  convention,
  facture,
  encaisse,
  breakEven,
}: {
  months: string[];
  objectif: number[];
  convention: number[];
  facture: number[];
  encaisse: number[];
  breakEven: number | null;
}) {
  let objCumul = 0;
  let factureCumul = 0;
  const data = months.map((month, index) => {
    objCumul += objectif[index] ?? 0;
    factureCumul += facture[index] ?? 0;
    return {
      month: formatMonthAxis(month),
      objectif: objectif[index] ?? 0,
      convention: convention[index] ?? 0,
      facture: facture[index] ?? 0,
      encaisse: encaisse[index] ?? 0,
      cumulObjectif: objCumul,
      cumulRealise: factureCumul,
    };
  });
  const caption = peakMonthsCaption(months, objectif);

  return (
    <section className="rounded-[28px] border border-[#1E2747] bg-[#111831] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-[#EEF0F8]">Conventionné, facturé, encaissé</h2>
          <p className="mt-1 text-sm text-[#8F98B8]">{caption}</p>
        </div>
      </div>
      <div className="mt-4 h-80">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} barGap={2}>
            <defs>
              <linearGradient id="cumulFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3FD0B8" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#3FD0B8" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#1E2747" strokeDasharray="3 6" vertical={false} />
            <XAxis dataKey="month" stroke="#8F98B8" tickLine={false} fontSize={12} />
            <YAxis
              stroke="#8F98B8"
              tickLine={false}
              fontSize={12}
              tickFormatter={(value) => `${Math.round(Number(value) / 1000)} k`}
            />
            <Tooltip
              formatter={(value, name) => [formatEuro(Number(value ?? 0)), String(name)]}
              contentStyle={{ background: "#0D1328", border: "1px solid #1E2747", borderRadius: 16 }}
            />
            <Legend align="right" verticalAlign="top" wrapperStyle={{ color: "#8F98B8", fontSize: 12 }} />
            <Bar dataKey="objectif" name="Objectif conventionné" fill="#6E5BFF" radius={[8, 8, 0, 0]} maxBarSize={16} />
            <Bar dataKey="convention" name="Signé" fill="#C4BAFF" radius={[8, 8, 0, 0]} maxBarSize={16} />
            <Bar dataKey="facture" name="Facturé" fill="#5EA2FF" radius={[8, 8, 0, 0]} maxBarSize={16} />
            <Bar dataKey="encaisse" name="Encaissé" fill="#6BE39B" radius={[8, 8, 0, 0]} maxBarSize={16} />
            <Area dataKey="cumulObjectif" name="Cumul objectif" stroke="none" fill="url(#cumulFill)" />
            <Line dataKey="cumulObjectif" name="Cumul objectif" stroke="#3FD0B8" strokeWidth={2} dot={{ r: 4, stroke: "#0A0F1E", strokeWidth: 2, fill: "#3FD0B8" }} />
            <Line dataKey="cumulRealise" name="Cumul réalisé" stroke="#6BE39B" strokeWidth={2} dot={false} />
            {breakEven != null ? (
              <ReferenceLine y={breakEven} stroke="#F2CF6B" strokeDasharray="4 4" label={{ value: "Seuil de rentabilité", fill: "#F2CF6B", fontSize: 11, position: "right" }} />
            ) : null}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
