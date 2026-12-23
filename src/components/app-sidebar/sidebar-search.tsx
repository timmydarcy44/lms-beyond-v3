"use client";

import { Search } from "lucide-react";
import { SidebarTooltip } from "@/components/app-sidebar/sidebar-tooltip";

export function SidebarSearch({
  placeholder,
  collapsed,
  onOpen,
}: {
  placeholder: string;
  collapsed: boolean;
  onOpen: () => void;
}) {
  const button = (
    <button
      type="button"
      onClick={onOpen}
      className="flex h-10 w-full items-center gap-2 rounded-[12px] border border-white/[0.08] bg-white/[0.045] px-3 text-left text-[13px] text-[#C9CEEA] outline-none hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-[#6E5BFF]"
    >
      <Search className="h-4 w-4 shrink-0" />
      {!collapsed ? (
        <>
          <span className="min-w-0 flex-1 truncate">{placeholder}</span>
          <kbd className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-semibold text-[#8F98B8]">
            ⌘K
          </kbd>
        </>
      ) : null}
    </button>
  );
  if (collapsed) {
    return (
      <SidebarTooltip label="Rechercher (⌘K)">
        <span className="flex justify-center">{button}</span>
      </SidebarTooltip>
    );
  }
  return button;
}
