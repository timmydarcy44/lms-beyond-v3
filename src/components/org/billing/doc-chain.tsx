"use client";

import { DocTile } from "@/components/org/billing/doc-tile";
import type { OrgBillingGroup } from "@/lib/entreprise/list-org-billing-hub";

export function DocChain({ chain }: { chain: OrgBillingGroup["chain"] }) {
  return (
    <div className="flex flex-col items-stretch gap-2 max-[1100px]:flex-col min-[1100px]:flex-row min-[1100px]:items-center">
      <DocTile tile={chain.devis} />
      <span className="hidden shrink-0 text-[#C5C9D6] min-[1100px]:block" aria-hidden>
        ›
      </span>
      <DocTile tile={chain.convention} />
      <span className="hidden shrink-0 text-[#C5C9D6] min-[1100px]:block" aria-hidden>
        ›
      </span>
      <DocTile tile={chain.invoice} />
    </div>
  );
}
