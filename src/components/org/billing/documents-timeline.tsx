"use client";

import { Download, FileText } from "lucide-react";
import { formatHt, monthLabel, shortDocDate } from "@/lib/entreprise/org-billing-model";
import type { OrgBillingTimelineItem } from "@/lib/entreprise/list-org-billing-hub";

const KIND_LABEL = { devis: "Devis", convention: "Convention", invoice: "Facture" } as const;

export function DocumentsTimeline({ items }: { items: OrgBillingTimelineItem[] }) {
  const months: Array<{ key: string; label: string; rows: OrgBillingTimelineItem[] }> = [];
  for (const item of items) {
    const key = item.issuedAt ? item.issuedAt.slice(0, 7) : "sans-date";
    const last = months[months.length - 1];
    if (last?.key === key) last.rows.push(item);
    else months.push({ key, label: item.issuedAt ? monthLabel(item.issuedAt) : "Sans date", rows: [item] });
  }

  return (
    <div className="space-y-8">
      {months.map((month) => (
        <section key={month.key}>
          <h2 className="mb-3 text-[18px] font-extrabold text-[#0E1230]">{month.label}</h2>
          <ul className="overflow-hidden rounded-[26px] bg-white">
            {month.rows.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center gap-3 border-b border-[#F0F1F5] px-5 py-4 last:border-0">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[#F4F3FA] text-[#6E5BFF]">
                  <FileText className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-[#0E1230]">
                    {KIND_LABEL[row.kind]}
                    {row.number ? ` ${row.number}` : ""}
                  </p>
                  <p className="truncate text-[13px] text-[#5B6380]">{row.title}</p>
                </div>
                <p className="text-sm text-[#5B6380]">{shortDocDate(row.issuedAt) ?? "—"}</p>
                <p className="text-sm font-semibold text-[#5B6380]">{row.statusLabel}</p>
                <p className="text-sm font-extrabold tabular-nums text-[#0E1230]">{formatHt(row.amountHtCents)}</p>
                <a
                  href={row.href}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F4F1] text-[#0E1230]"
                  aria-label={`Télécharger ${KIND_LABEL[row.kind]}`}
                >
                  <Download className="h-4 w-4" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
