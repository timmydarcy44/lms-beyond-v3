"use client";

import { formatEuro, formatPct } from "@/lib/business-plan/compute";
import { exerciceYearLabel } from "@/lib/business-plan/labels";

export function BalanceCard({
  startsOn,
  endsOn,
  caObjectif,
  caConvention,
  caFacture,
  caEncaisse,
  result,
  openingCash,
  cashTotal,
  breakEven,
  admitted,
  admittedTarget,
  admittedNames = [],
  opcoDelayDays = 90,
}: {
  startsOn: string;
  endsOn: string;
  caObjectif: number;
  caConvention: number;
  caFacture: number;
  caEncaisse: number;
  result: number;
  openingCash: number;
  cashTotal: number;
  breakEven: number | null;
  admitted: number;
  admittedTarget: number;
  admittedNames?: string[];
  opcoDelayDays?: number;
}) {
  const conventionPct = caObjectif > 0 ? (caConvention / caObjectif) * 100 : 0;
  const billedPct = caObjectif > 0 ? (caFacture / caObjectif) * 100 : 0;
  const resultPct = caObjectif > 0 ? (result / caObjectif) * 100 : 0;
  const thresholdPct = caObjectif > 0 && breakEven != null ? Math.min(100, (breakEven / caObjectif) * 100) : 0;
  const admitPct = admittedTarget > 0 ? Math.min(100, (admitted / admittedTarget) * 100) : 0;
  const positive = result >= 0;
  const ring = 2 * Math.PI * 18;

  return (
    <section
      className="grid gap-6 rounded-[28px] p-6 max-[1199px]:grid-cols-1 min-[1200px]:grid-cols-[1fr_auto_280px]"
      style={{
        background:
          "radial-gradient(1200px 280px at 92% -10%, rgba(139,123,255,0.45), transparent 55%), linear-gradient(140deg, #121A3D, #1A1650 65%, #2B1E8F)",
      }}
    >
      <div>
        <p className="text-sm text-[#C4BAFF]">Objectif de CA conventionné {exerciceYearLabel(startsOn, endsOn)}</p>
        <p className="mt-2 text-[52px] font-extrabold leading-none tracking-[-1.5px] text-white">{formatEuro(caObjectif)}</p>
        <p className="mt-2 max-w-xl text-sm text-[#C9D2E8]">
          Une convention signée est une facture à suivre, pas encore acquittée. L’OPCO peut mettre jusqu’à {opcoDelayDays}{" "}
          jours à payer, sauf paiement sur le PDC de l’entreprise.
        </p>
        <div className="relative mt-6 h-2 overflow-hidden rounded-full bg-white/15">
          <div className="h-full rounded-full bg-[#8B7BFF]" style={{ width: `${Math.min(100, conventionPct)}%` }} />
          {breakEven != null ? (
            <span
              className="absolute top-[-4px] h-4 w-0.5 bg-[#F2CF6B]"
              style={{ left: `${thresholdPct}%` }}
              title="Seuil de rentabilité"
            />
          ) : null}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <span className="text-[#C9D2E8]">
            {formatEuro(caConvention)} conventionné · {formatPct(conventionPct)}
          </span>
          <span className="text-[#C9D2E8]">
            {formatEuro(caFacture)} facturé · {formatPct(billedPct)}
          </span>
          <span className="text-[#6BE39B]">{formatEuro(caEncaisse)} encaissé</span>
          <span className="text-[#F2CF6B]">Seuil · {breakEven == null ? "—" : formatEuro(breakEven)}</span>
        </div>
      </div>
      <div className="hidden w-px bg-white/15 min-[1200px]:block" />
      <div className="flex flex-col justify-between gap-4">
        <div>
          <p className="text-sm text-[#C4BAFF]">Résultat prévisionnel</p>
          <p className={`mt-1 text-[32px] font-extrabold ${positive ? "text-[#6BE39B]" : "text-[#FF6B7D]"}`}>
            {positive ? "+" : ""}
            {formatEuro(result).replace("−", "−")}
          </p>
          <p className="mt-1 text-sm text-[#C9D2E8]">soit {formatPct(resultPct)} du CA objectif (sur facturé)</p>
          <p className="mt-3 text-sm text-[#C4BAFF]">
            Trésorerie de départ {formatEuro(openingCash)} → {formatEuro(cashTotal)} en fin d’exercice
          </p>
        </div>
        <div className="flex items-center gap-3">
          <svg width="52" height="52" viewBox="0 0 44 44" aria-hidden>
            <circle cx="22" cy="22" r="18" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="4" />
            <circle
              cx="22"
              cy="22"
              r="18"
              fill="none"
              stroke="#6BE39B"
              strokeWidth="4"
              strokeDasharray={`${(admitPct / 100) * ring} ${ring}`}
              strokeLinecap="round"
              transform="rotate(-90 22 22)"
            />
            <text x="22" y="26" textAnchor="middle" fontSize="9" fill="#EEF0F8" fontWeight="700">
              {Math.round(admitPct)}%
            </text>
          </svg>
          <div>
            <p className="text-sm font-semibold text-[#EEF0F8]">
              Apprenants admis {admitted} / {admittedTarget}
            </p>
            {admittedNames.length ? (
              <p className="mt-0.5 text-xs text-[#C9D2E8]">{admittedNames.slice(0, 8).join(" · ")}</p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
