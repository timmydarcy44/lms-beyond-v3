"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SidebarTooltip({
  label,
  children,
  side = "right",
}: {
  label: string;
  children: ReactNode;
  side?: "right" | "top";
}) {
  return (
    <span className="relative inline-flex">
      {children}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute z-[80] hidden whitespace-nowrap rounded-lg bg-[#0B1022] px-2.5 py-1.5 text-[12px] font-semibold text-white shadow-lg ring-1 ring-white/10",
          "group-hover:block group-focus-visible:block group-focus-within:block",
          side === "right" ? "left-full top-1/2 ml-3 -translate-y-1/2" : "bottom-full left-1/2 mb-2 -translate-x-1/2",
        )}
      >
        {label}
      </span>
    </span>
  );
}
