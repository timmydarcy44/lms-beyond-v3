"use client";

import type { ReactNode } from "react";
import { Building2, Download, FileSpreadsheet } from "lucide-react";
import { formatHt } from "@/lib/entreprise/org-billing-model";
import type { OrgBillingHub } from "@/lib/entreprise/list-org-billing-hub";

export function BillingSummaryCard({
  hub,
  onBillingInfo,
}: {
  hub: OrgBillingHub;
  onBillingInfo: () => void;
}) {
  const remaining =
    hub.remainingToPayCents == null ? "—" : formatHt(hub.remainingToPayCents);

  return (
    <section
      className="overflow-hidden rounded-[26px] px-6 py-7 text-white sm:px-8"
      style={{
        background:
          "radial-gradient(1200px 280px at 92% -10%, rgba(110,91,255,0.55), transparent 55%), linear-gradient(140deg, #0E1230, #1A1650 70%, #2B1E8F)",
      }}
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-sm text-white/70">Facturé par Byound en {hub.year}</p>
          <p className="mt-2 font-extrabold tabular-nums tracking-[-0.04em] text-[40px] sm:text-[46px]">
            {formatHt(hub.billedHtCents)}
          </p>
          <p className="mt-2 text-sm text-white/65">
            {hub.formationCount} formation{hub.formationCount > 1 ? "s" : ""} · {hub.documentCount} document
            {hub.documentCount > 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-4">
          <RoundAction href={hub.zipAllHref} icon={<Download className="h-5 w-5" />} label="Tout télécharger" />
          <RoundAction href={hub.csvHref} icon={<FileSpreadsheet className="h-5 w-5" />} label="Export compta" />
          <button
            type="button"
            onClick={onBillingInfo}
            className="flex w-[104px] flex-col items-center gap-2 text-center"
            aria-label="Infos de facturation"
          >
            <span className="grid h-14 w-14 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15">
              <Building2 className="h-5 w-5" />
            </span>
            <span className="text-[12px] font-semibold leading-tight text-white/80">Infos de facturation</span>
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-3 max-[1100px]:grid-cols-2 sm:grid-cols-2 xl:grid-cols-4">
        <MiniTile
          label="Devis à signer"
          value={String(hub.quotesToSign.count)}
          hint={formatHt(hub.quotesToSign.htCents)}
          valueClass="text-[#F2CF6B]"
        />
        <MiniTile
          label="Conventions signées"
          value={String(hub.conventionsSigned.count)}
          hint={formatHt(hub.conventionsSigned.htCents)}
        />
        <MiniTile
          label="Factures"
          value={String(hub.invoices.count)}
          hint={formatHt(hub.invoices.htCents)}
        />
        <MiniTile label="Reste à régler" value={remaining} hint="selon les paiements reçus" />
      </div>
    </section>
  );
}

function RoundAction({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
  return (
    <a href={href} className="flex w-[104px] flex-col items-center gap-2 text-center" aria-label={label}>
      <span className="grid h-14 w-14 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15">
        {icon}
      </span>
      <span className="text-[12px] font-semibold leading-tight text-white/80">{label}</span>
    </a>
  );
}

function MiniTile({
  label,
  value,
  hint,
  valueClass = "text-white",
}: {
  label: string;
  value: string;
  hint: string;
  valueClass?: string;
}) {
  return (
    <div className="rounded-[22px] bg-white/10 px-4 py-4 ring-1 ring-white/10">
      <p className="text-[13px] text-white/70">{label}</p>
      <p className={`mt-2 text-[28px] font-extrabold tabular-nums ${valueClass}`}>{value}</p>
      <p className="mt-1 text-[12px] text-white/55">{hint}</p>
    </div>
  );
}
