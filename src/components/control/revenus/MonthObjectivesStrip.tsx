"use client";

import { formatEuro } from "@/lib/business-plan/compute";
import { formatMonthAxis } from "@/lib/business-plan/labels";
import { agendaTodayKey } from "@/lib/control/agenda/dates";

export function MonthObjectivesStrip({
  months,
  objectifs,
  conventions,
  factures,
  encaisses,
}: {
  months: string[];
  objectifs: number[];
  conventions?: number[];
  factures?: number[];
  encaisses?: number[];
}) {
  const current = agendaTodayKey().slice(0, 7);
  return (
    <section className="rounded-[28px] border border-[#1E2747] bg-[#111831] p-5">
      <h2 className="text-base font-extrabold text-[#EEF0F8]">Objectif ce mois-ci</h2>
      <p className="mt-1 text-sm text-[#8F98B8]">
        Les montants visés sont du <span className="font-semibold text-[#C9D2E8]">CA conventionné</span> (engagement signé),
        pas la facture émise ni l’encaissement.
      </p>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {months.map((month, index) => {
          const objectif = objectifs[index] ?? 0;
          const convention = conventions?.[index] ?? 0;
          const facture = factures?.[index] ?? 0;
          const encaisse = encaisses?.[index] ?? 0;
          const here = month === current;
          return (
            <article
              key={month}
              className="min-w-[124px] shrink-0 rounded-2xl px-3 py-3"
              style={{
                background: here ? "#6E5BFF22" : "#0D1328",
                boxShadow: here ? "inset 0 0 0 1px #6E5BFF" : undefined,
              }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8F98B8]">
                {formatMonthAxis(month)} {month.slice(2, 4)}
                {here ? " · maintenant" : ""}
              </p>
              <p className="mt-1 text-[11px] text-[#C4BAFF]">Conventionné visé</p>
              <p className="mt-1 text-[18px] font-extrabold tabular-nums text-[#EEF0F8]">{formatEuro(objectif)}</p>
              {conventions ? (
                <p className="mt-2 text-[11px] text-[#C9D2E8]">{formatEuro(convention)} signé</p>
              ) : null}
              {factures ? <p className="text-[11px] text-[#8F98B8]">{formatEuro(facture)} facturé</p> : null}
              {encaisses ? <p className="text-[11px] text-[#6BE39B]">{formatEuro(encaisse)} encaissé</p> : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
