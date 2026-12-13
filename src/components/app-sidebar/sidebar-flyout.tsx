"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CountPill } from "@/components/app-sidebar/sidebar-item";
import { navHrefWithSaasLock } from "@/lib/entreprise/saas-access";
import { itemIsActive } from "@/lib/nav/match";
import type { NavCount, NavItemConfig } from "@/lib/nav/types";
import { cn } from "@/lib/utils";

export function SidebarFlyout({
  label,
  items,
  pathname,
  search,
  counts,
  countsReady,
  onNavigate,
  trigger,
}: {
  label: string;
  items: NavItemConfig[];
  pathname: string;
  search: string;
  counts: Record<string, NavCount>;
  countsReady: boolean;
  onNavigate?: () => void;
  trigger: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(event) => {
        if (!root.current?.contains(event.relatedTarget as Node)) setOpen(false);
      }}
    >
      {trigger}
      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute left-full top-0 z-[90] ml-3 w-[220px] rounded-[14px] border border-[#FFFFFF1A] bg-[#1A2246] p-2 shadow-2xl"
        >
          <p className="px-2 pb-1 pt-0.5 text-[12px] font-extrabold text-white">{label}</p>
          {items.map((item) => {
            const active = item.href ? itemIsActive(pathname, search, item) : false;
            const count = item.countKey ? counts[item.countKey] : undefined;
            if (item.soon || !item.href) {
              return (
                <span key={item.id} className="flex h-[34px] items-center rounded-[11px] px-2 text-[13px] text-[#5C657F]">
                  {item.label}
                </span>
              );
            }
            const Comp = item.hardNav ? "a" : "a";
            return (
              <Comp
                key={item.id}
                href={navHrefWithSaasLock(item.href, item.lock)}
                role="menuitem"
                aria-current={active ? "page" : undefined}
                onClick={onNavigate}
                className={cn(
                  "flex h-[34px] items-center gap-2 rounded-[11px] px-2 text-[13px] font-semibold text-[#C9CDDA] outline-none hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-[#6E5BFF]",
                  active && "bg-[#FFFFFF14] font-extrabold text-white",
                )}
              >
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                <CountPill count={count} reserved={!countsReady && Boolean(item.countKey)} />
              </Comp>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
