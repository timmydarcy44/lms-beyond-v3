"use client";

import { ChevronDown } from "lucide-react";
import { CountPill, SidebarItem } from "@/components/app-sidebar/sidebar-item";
import { SidebarTooltip } from "@/components/app-sidebar/sidebar-tooltip";
import type { NavCount, NavThemeConfig } from "@/lib/nav/types";
import { cn } from "@/lib/utils";
import { NavIcon } from "@/components/app-sidebar/nav-icons";

export function SidebarTheme({
  theme,
  pathname,
  open,
  onToggle,
  collapsed,
  counts,
  countsReady,
  onNavigate,
}: {
  theme: NavThemeConfig;
  pathname: string;
  open: boolean;
  onToggle: () => void;
  collapsed: boolean;
  counts: Record<string, NavCount>;
  countsReady: boolean;
  onNavigate?: () => void;
}) {
  const panelId = `sidebar-theme-${theme.id}`;
  const urgentSum = theme.items.reduce((sum, item) => {
    const count = item.countKey ? counts[item.countKey] : undefined;
    if (count && count.tone === "urgent" && count.value > 0) return sum + count.value;
    return sum;
  }, 0);
  const firstHref = theme.items[0]?.href ?? "#";

  if (collapsed) {
    const create = theme.items.find((item) => item.accent === "create");
    const home = theme.items.find((item) => item.accent !== "create") ?? theme.items[0];
    const tooltip =
      urgentSum > 0 ? `${theme.label} · ${urgentSum} à traiter` : theme.label;
    return (
      <div className="flex flex-col items-center gap-1 py-1">
        <div className="h-px w-8 bg-white/10" />
        {home ? (
          <SidebarTooltip label={tooltip}>
            <a
              href={home.href}
              onClick={onNavigate}
              className="group relative flex h-10 w-10 items-center justify-center rounded-[10px] text-white/75 outline-none hover:bg-white/5 hover:text-white focus-visible:ring-2 focus-visible:ring-[#6E5BFF]"
            >
              <NavIcon name={theme.icon} />
              {urgentSum > 0 ? (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#FF6B7D]" />
              ) : null}
            </a>
          </SidebarTooltip>
        ) : null}
        {create ? (
          <SidebarItem
            item={create}
            pathname={pathname}
            collapsed
            countsReady={countsReady}
            onNavigate={onNavigate}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex h-10 w-full items-center gap-2 rounded-[10px] px-2 text-left text-[14px] font-extrabold text-white outline-none hover:bg-white/[0.04] focus-visible:ring-2 focus-visible:ring-[#6E5BFF]"
      >
        <NavIcon name={theme.icon} />
        <span className="min-w-0 flex-1 truncate">{theme.label}</span>
        {!open && urgentSum > 0 ? <CountPill count={{ value: urgentSum, tone: "urgent" }} /> : null}
        <ChevronDown className={cn("h-4 w-4 text-white/50 transition-transform duration-200", open && "rotate-180")} />
      </button>
      <div
        id={panelId}
        className={cn(
          "grid motion-reduce:transition-none",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
        style={{ transition: "grid-template-rows 200ms ease" }}
      >
        <div className="overflow-hidden">
          <div className="ml-5 space-y-0.5 border-l border-white/[0.15] py-1 pl-3">
            {theme.items.map((item) => (
              <SidebarItem
                key={item.id}
                item={item}
                pathname={pathname}
                collapsed={false}
                count={item.countKey ? counts[item.countKey] : undefined}
                countsReady={countsReady}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">{firstHref}</span>
    </div>
  );
}
