"use client";

import { ChevronDown } from "lucide-react";
import { CountPill } from "@/components/app-sidebar/sidebar-item";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function SidebarGroup({
  id,
  title,
  open,
  onToggle,
  urgentSum,
  collapsed,
  children,
}: {
  id: string;
  title: string;
  open: boolean;
  onToggle: () => void;
  urgentSum: number;
  collapsed: boolean;
  children: ReactNode;
}) {
  const panelId = `sidebar-group-${id}`;
  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-0.5">
        <div className="my-1 h-px w-8 bg-white/10" />
        {children}
      </div>
    );
  }

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex h-7 w-full items-center gap-2 px-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#6E5BFF]"
      >
        <span className="min-w-0 flex-1 truncate text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#6E7799]">
          {title}
        </span>
        {!open && urgentSum > 0 ? <CountPill count={{ value: urgentSum, tone: "urgent" }} /> : null}
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-[#6E7799] transition-transform duration-200 motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>
      <div
        id={panelId}
        className={cn("grid motion-reduce:transition-none", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}
        style={{ transition: "grid-template-rows 200ms ease" }}
      >
        <div className="overflow-hidden">
          <div className="space-y-0.5 py-0.5">{children}</div>
        </div>
      </div>
    </div>
  );
}
