"use client";

import { formatEuro } from "@/lib/business-plan/compute";
import { formatMonthAxis } from "@/lib/business-plan/labels";
import { agendaTodayKey } from "@/lib/control/agenda/dates";

export function MonthObjectivesStrip({
  months,
  objectifs,
  realises,
}: {
  months: string[];
  objectifs: number[];
  realises?: number[];
}) {
  const current = agendaTodayKey().slice(0, 7);
  return (
    <section className="rounded-[28px] border border-[#1E2747] bg-[#111831] p-5">
      <h2 className="text-base font-extrabold text-[#EEF0F8]">Objectif ce mois-ci</h2>
      <p className="mt-1 text-sm text-[#8F98B8]">Chiffre d’affaires visé, mois par mois — pas le cumul.</p>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {months.map((month, index) => {
          const objectif = objectifs[index] ?? 0;
          const realise = realises?.[index] ?? 0;
          const here = month === current;
          return (
            <article
              key={month}
              className="min-w-[112px] shrink-0 rounded-2xl px-3 py-3"
              style={{
                background: here ? "#6E5BFF22" : "#0D1328",
                boxShadow: here ? "inset 0 0 0 1px #6E5BFF" : undefined,
              }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8F98B8]">
                {formatMonthAxis(month)} {month.slice(2, 4)}
                {here ? " · maintenant" : ""}
              </p>
              <p className="mt-1 text-[11px] text-[#C4BAFF]">Objectif ce mois-ci</p>
              <p className="mt-1 text-[18px] font-extrabold tabular-nums text-[#EEF0F8]">{formatEuro(objectif)}</p>
              {realises ? (
                <p className="mt-1 text-[11px] text-[#8F98B8]">{formatEuro(realise)} facturé</p>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
