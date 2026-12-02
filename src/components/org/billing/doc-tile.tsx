"use client";

import { Download, FileText } from "lucide-react";
import type { OrgBillingTile } from "@/lib/entreprise/list-org-billing-hub";

const KIND_LABEL = { devis: "Devis", convention: "Convention", invoice: "Facture" } as const;

export function DocTile({ tile }: { tile: OrgBillingTile }) {
  const label = KIND_LABEL[tile.kind];
  if (tile.state === "upcoming") {
    return (
      <div className="flex min-h-[72px] min-w-0 flex-1 items-center gap-3 rounded-[18px] border border-dashed border-[#DADCE5] bg-transparent px-4 py-3 text-[#5B6380]">
        <FileText className="h-4 w-4 shrink-0" aria-hidden />
        <span>
          <span className="block text-sm font-semibold">{label}</span>
          <span className="text-[12px]">À venir</span>
        </span>
      </div>
    );
  }

  const action = tile.state === "action";
  const meta = [tile.number, tile.dateLabel].filter(Boolean).join(" · ");
  const inner = (
    <>
      <FileText className="h-4 w-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-sm font-semibold text-[#0E1230]">{label}</span>
          <span
            className="grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold"
            style={
              action
                ? { background: "#FFF3D1", color: "#7A5200" }
                : { background: "#E1F6EA", color: "#0C6B3A" }
            }
            aria-label={action ? "Action requise" : "Document émis"}
          >
            {action ? "!" : "✓"}
          </span>
        </span>
        <span className="block truncate text-[12px] text-[#5B6380]">{meta || "—"}</span>
        {tile.extraCount > 0 ? (
          <span className="text-[12px] font-semibold text-[#6E5BFF]">+{tile.extraCount} versions</span>
        ) : null}
      </span>
      <Download className="h-4 w-4 shrink-0 text-[#5B6380]" aria-hidden />
    </>
  );

  const className = `flex min-h-[72px] min-w-0 flex-1 items-center gap-3 rounded-[18px] px-4 py-3 ${
    action ? "bg-[#FFF8E5]" : "bg-[#F7F4FF]"
  }`;

  if (!tile.href) {
    return <div className={className}>{inner}</div>;
  }

  return (
    <a href={tile.href} className={className} aria-label={`Télécharger ${label}${meta ? ` ${meta}` : ""}`}>
      {inner}
    </a>
  );
}
