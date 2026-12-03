"use client";

import { formatEuro, formatK } from "@/lib/business-plan/compute";
import { formatMonthAxis, formatMonthRange } from "@/lib/business-plan/labels";

export function MonthlyResultStrip({
  months,
  results,
  cash,
  openingCash,
  cashTotal,
  negativeMonths,
}: {
  months: string[];
  results: number[];
  cash: number[];
  openingCash: number;
  cashTotal: number;
  negativeMonths: string[];
}) {
  const series = [openingCash, ...cash];
  const labels = ["Départ", ...months];
  const max = Math.max(1, ...series.map((value) => Math.abs(value)));
  const last = months[months.length - 1];
  const positive = cashTotal >= 0;
  return (
    <section className="grid gap-6 rounded-[28px] border border-[#1E2747] bg-[#111831] p-5 min-[900px]:grid-cols-[260px_1fr]">
      <div>
        <p className="text-sm text-[#8F98B8]">Trésorerie de départ</p>
        <p className="mt-1 text-xl font-extrabold text-[#EEF0F8]">{formatEuro(openingCash)}</p>
        <p className="mt-1 text-[12px] text-[#8F98B8]">Cash actuel, pas le résultat de septembre.</p>
        <p className="mt-4 text-sm text-[#8F98B8]">Trésorerie à fin {last ? formatMonthAxis(last) : ""}</p>
        <p className={`mt-1 text-[28px] font-extrabold ${positive ? "text-[#6BE39B]" : "text-[#FF6B7D]"}`}>
          {formatEuro(cashTotal)}
        </p>
        {negativeMonths.length ? (
          <p className="mt-3 text-sm font-semibold text-[#FF6B7D]">
            Résultat du mois négatif {negativeMonths.length} · {formatMonthRange(negativeMonths)}
          </p>
        ) : null}
      </div>
      <div>
        <p className="mb-3 text-sm font-semibold text-[#8F98B8]">Trésorerie mois par mois (départ {formatEuro(openingCash)})</p>
        <div className="flex items-end gap-2 overflow-x-auto pb-1">
          {series.map((value, index) => {
            const height = Math.max(4, (Math.abs(value) / max) * 72);
            const up = value >= 0;
            const label = labels[index] === "Départ" ? "Départ" : formatMonthAxis(months[index - 1]!).replace(".", "") + "/" + months[index - 1]!.slice(2, 4);
            return (
              <div key={`${labels[index]}-${index}`} className="flex w-14 shrink-0 flex-col items-center">
                <span className={`text-[11px] font-semibold ${index === 0 ? "text-[#F2CF6B]" : up ? "text-[#6BE39B]" : "text-[#FF6B7D]"}`}>
                  {formatK(value)}
                </span>
                <div className="mt-1 flex h-20 w-7 items-end justify-center">
                  <span className="w-4 rounded-t-md" style={{ height, background: index === 0 ? "#F2CF6B" : up ? "#6BE39B" : "#FF6B7D" }} />
                </div>
                <span className="mt-1 text-[11px] text-[#8F98B8]">{label}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] text-[#8F98B8]">
          Les barres suivantes ajoutent le résultat du mois. Septembre n’est pas une trésorerie de 137 k€ à l’ouverture.
        </p>
      </div>
    </section>
  );
}
