"use client";

import Link from "next/link";
import { DocChain } from "@/components/org/billing/doc-chain";
import { avatarColor } from "@/lib/entreprise/org-billing-model";
import type { OrgBillingGroup } from "@/lib/entreprise/list-org-billing-hub";

export function TrainingDocCard({ group }: { group: OrgBillingGroup }) {
  const initial = (group.title.trim()[0] || "F").toUpperCase();
  const color = avatarColor(group.title);
  const chipClass =
    group.chip.tone === "green"
      ? "bg-[#E1F6EA] text-[#0C6B3A]"
      : group.chip.tone === "amber"
        ? "bg-[#FFF3D1] text-[#7A5200]"
        : "bg-[#EEF0F6] text-[#5B6380]";

  const action =
    group.urgency === "a_signer"
      ? { href: group.signHref || group.chain.devis.href, label: "Signer le devis →", dark: true }
      : group.urgency === "a_regler"
        ? { href: group.chain.invoice.href, label: "Régler la facture →", dark: true }
        : { href: group.zipHref, label: "Tout télécharger", dark: false };

  const titleNode = (
    <span className="block truncate text-[17px] font-extrabold text-[#0E1230]">{group.title}</span>
  );

  return (
    <article className="rounded-[26px] bg-white p-5 shadow-none sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-sm font-extrabold text-white"
            style={{ background: color }}
            aria-hidden
          >
            {initial}
          </span>
          <div className="min-w-0">
            {group.proposalHref ? (
              <Link href={group.proposalHref} className="hover:underline">
                {titleNode}
              </Link>
            ) : (
              titleNode
            )}
            <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[12px] font-bold ${chipClass}`}>
              {group.chip.label}
            </span>
          </div>
        </div>
        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          <p className="text-right text-[18px] font-extrabold tabular-nums text-[#0E1230]">{group.amountLabel}</p>
          {action.href ? (
            action.dark ? (
              <a
                href={action.href}
                className="inline-flex items-center justify-center rounded-full bg-[#0E1230] px-4 py-2 text-sm font-semibold text-white"
              >
                {action.label}
              </a>
            ) : (
              <a
                href={action.href}
                className="inline-flex items-center justify-center rounded-full bg-[#EEF0F6] px-4 py-2 text-sm font-semibold text-[#0E1230]"
              >
                ⇩ {action.label}
              </a>
            )
          ) : null}
        </div>
      </div>
      <div className="mt-5">
        <DocChain chain={group.chain} />
      </div>
    </article>
  );
}
