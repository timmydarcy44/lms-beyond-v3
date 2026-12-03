"use client";

import Link from "next/link";
import { formatMonthPill, formatMonthRange } from "@/lib/business-plan/labels";

export function TreasuryAlert({ months, exerciceId }: { months: string[]; exerciceId: string }) {
  if (!months.length) return null;
  const hl = months.join(",");
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-[28px] border border-[#FF6B7D33] bg-[#FF6B7D14] px-5 py-4">
      <div className="flex items-start gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#FF6B7D] text-sm font-extrabold text-white">!</span>
        <div>
          <p className="font-extrabold text-[#EEF0F8]">
            Trésorerie : {months.length} mois avec un résultat négatif
          </p>
          <p className="mt-1 text-sm text-[#8F98B8]">Prévoir une réserve ou décaler des charges sur ces mois.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {months.map((month) => (
              <span key={month} className="rounded-full bg-[#FF6B7D22] px-3 py-1 text-[12px] font-semibold text-[#FF6B7D]">
                {formatMonthPill(month)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <Link
        href={`/super/revenus/plan?exerciceId=${exerciceId}&hl=${hl}`}
        className="text-sm font-semibold text-[#FF6B7D]"
      >
        Voir le plan →
      </Link>
    </section>
  );
}

export function treasuryCaption(months: string[]) {
  return formatMonthRange(months);
}
