"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { NavIcon } from "@/components/app-sidebar/nav-icons";
import { SidebarTooltip } from "@/components/app-sidebar/sidebar-tooltip";
import type { NavCount, NavItemConfig } from "@/lib/nav/types";
import { cn } from "@/lib/utils";

export const COUNT_COLORS = {
  urgent: "#FF6B7D",
  wait: "#F2CF6B",
  info: "#6E5BFF",
  volume: "#8F98B8",
} as const;

export function CountPill({
  count,
  reserved,
}: {
  count?: NavCount;
  reserved?: boolean;
}) {
  if (reserved && (!count || count.value <= 0)) {
    return <span className="inline-block h-5 w-5 shrink-0" aria-hidden />;
  }
  if (!count || count.value <= 0) return null;
  if (count.tone === "volume") {
    return <span className="text-[12px] font-semibold tabular-nums text-[#8F98B8]">{count.value}</span>;
  }
  const bg = COUNT_COLORS[count.tone];
  return (
    <span
      className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-extrabold text-[#070B18]"
      style={{ background: bg }}
    >
      {count.value > 9 ? "9+" : count.value}
    </span>
  );
}

export function isItemActive(pathname: string, href: string, match?: "exact" | "prefix") {
  if (match === "exact" || href === "/dashboard/entreprise") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarItem({
  item,
  pathname,
  collapsed,
  count,
  countsReady,
  onNavigate,
}: {
  item: NavItemConfig;
  pathname: string;
  collapsed: boolean;
  count?: NavCount;
  countsReady: boolean;
  onNavigate?: () => void;
}) {
  const active = isItemActive(pathname, item.href, item.match);
  const create = item.accent === "create";
  const tooltip = count && count.value > 0 && count.context
    ? `${item.label} · ${count.value} ${count.context}`
    : count && count.value > 0
      ? `${item.label} · ${count.value}`
      : item.label;

  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-2 rounded-[10px] text-[13.5px] font-semibold text-[#C9CDDA] outline-none transition",
        "focus-visible:ring-2 focus-visible:ring-[#6E5BFF]",
        collapsed ? "h-10 w-10 justify-center" : item.icon ? "h-10 px-2" : "h-[33px] px-2",
        active && "bg-white/[0.09] font-extrabold text-white",
        create &&
          !collapsed &&
          "h-9 border border-dashed border-[#6E5BFF88] bg-[#6E5BFF1F] font-extrabold text-white",
        create && collapsed && "bg-[#6E5BFF] text-white",
      )}
    >
      {active && !collapsed ? (
        <span className="absolute -left-[13px] top-1/2 h-[18px] w-0.5 -translate-y-1/2 rounded-full bg-[#6E5BFF]" />
      ) : null}
      {create ? (
        <span
          className={cn(
            "inline-flex items-center justify-center rounded-[7px] bg-[#6E5BFF] text-white",
            collapsed ? "h-8 w-8" : "h-5 w-5",
          )}
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
        </span>
      ) : item.icon ? (
        <NavIcon name={item.icon} />
      ) : null}
      {!collapsed ? <span className="min-w-0 flex-1 truncate">{item.label}</span> : null}
      {!collapsed ? <CountPill count={count} reserved={!countsReady && Boolean(item.countKey)} /> : null}
      {collapsed && count && count.value > 0 && count.tone !== "volume" ? (
        <span
          className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full"
          style={{ background: COUNT_COLORS[count.tone] }}
        />
      ) : null}
    </Link>
  );

  if (!collapsed) return link;
  return <SidebarTooltip label={tooltip}>{link}</SidebarTooltip>;
}
