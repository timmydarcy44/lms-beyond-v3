"use client";

import { formatEuro, formatPct } from "@/lib/business-plan/compute";
import { BP_ACTIVITIES, BP_ACTIVITY_COLORS, BP_ACTIVITY_LABELS, type BpActivity } from "@/lib/business-plan/types";

export function ActivitySplit({
  objectif,
  convention,
  facture,
  encaisse,
}: {
  objectif: Record<BpActivity, number>;
  convention: Record<BpActivity, number>;
  facture: Record<BpActivity, number>;
  encaisse: Record<BpActivity, number>;
}) {
  const total = BP_ACTIVITIES.reduce((sum, key) => sum + objectif[key], 0);
  return (
    <section className="rounded-[28px] border border-[#1E2747] bg-[#111831] p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-extrabold text-[#EEF0F8]">Répartition par activité</h2>
        <span className="text-sm text-[#8F98B8]">4 activités</span>
      </div>
      <div className="mt-4 flex h-2 overflow-hidden rounded-full">
        {BP_ACTIVITIES.map((activity) => (
          <span
            key={activity}
            style={{ width: `${total ? (objectif[activity] / total) * 100 : 0}%`, background: BP_ACTIVITY_COLORS[activity] }}
          />
        ))}
      </div>
      <div className="mt-5 grid gap-3 max-[1199px]:grid-cols-2 min-[1200px]:grid-cols-4">
        {BP_ACTIVITIES.map((activity) => {
          const obj = objectif[activity];
          const real = facture[activity];
          const share = total ? (obj / total) * 100 : 0;
          const billedPct = obj ? (real / obj) * 100 : 0;
          return (
            <article key={activity} className="rounded-2xl bg-[#0D1328] p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid h-8 w-8 place-items-center rounded-full text-sm" style={{ background: `${BP_ACTIVITY_COLORS[activity]}33`, color: BP_ACTIVITY_COLORS[activity] }}>
                    ●
                  </span>
                  <p className="text-sm font-semibold text-[#EEF0F8]">{BP_ACTIVITY_LABELS[activity]}</p>
                </div>
                <span className="text-sm font-semibold" style={{ color: BP_ACTIVITY_COLORS[activity] }}>
                  {formatPct(share)}
                </span>
              </div>
              <p className="mt-3 text-[22px] font-extrabold text-[#EEF0F8]">{formatEuro(obj)}</p>
              <p className="text-[12px] text-[#8F98B8]">objectif conventionné</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#1E2747]">
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, billedPct)}%`, background: BP_ACTIVITY_COLORS[activity] }} />
              </div>
              <p className="mt-2 text-[12px] text-[#8F98B8]">
                {formatEuro(convention[activity] ?? 0)} signé · {formatEuro(real)} facturé · {formatEuro(encaisse[activity] ?? 0)}{" "}
                encaissé
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
