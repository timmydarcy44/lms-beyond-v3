"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Lock, Plus } from "lucide-react";
import { NavIcon } from "@/components/app-sidebar/nav-icons";
import { SidebarTooltip } from "@/components/app-sidebar/sidebar-tooltip";
import { navHrefWithSaasLock } from "@/lib/entreprise/saas-access";
import { isItemActive as matchActive } from "@/lib/nav/match";
import type { NavCount, NavItemConfig } from "@/lib/nav/types";
import { cn } from "@/lib/utils";

export const COUNT_COLORS = {
  urgent: "#FF6B7D",
  wait: "#F2CF6B",
  info: "#6E5BFF",
  unread: "#3A4675",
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
  const color = count.tone === "wait" ? "#070B18" : "#fff";
  return (
    <span
      className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-extrabold"
      style={{ background: bg, color }}
    >
      {count.value > 9 ? "9+" : count.value}
    </span>
  );
}

export function isItemActive(pathname: string, href: string, match?: "exact" | "prefix") {
  return matchActive(pathname, "", href, match);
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
  const search = useSearchParams()?.toString() ?? "";
  const active = matchActive(
    pathname,
    search,
    item.href,
    item.match,
    item.query,
    item.alsoPrefix,
    item.excludePrefix,
  );
  const create = item.accent === "create";
  const tooltip =
    count && count.value > 0 && count.context
      ? `${item.label} · ${count.value} ${count.context}`
      : count && count.value > 0
        ? `${item.label} · ${count.value}`
        : item.lock
        ? `${item.label} · inclus dans l’abonnement`
        : item.label;

  const className = cn(
    "group relative flex items-center gap-2 rounded-[11px] text-[13.5px] font-semibold text-[#C9CEEA] outline-none",
    "transition duration-200 motion-reduce:transition-none",
    "focus-visible:ring-2 focus-visible:ring-[#6E5BFF]",
    collapsed ? "h-[34px] w-10 justify-center" : create ? "h-[34px] px-1.5" : "h-[34px] px-2",
    !active && !create && "hover:bg-white/[0.06]",
    active && !create && "bg-white/10 font-extrabold text-white",
    create &&
      !collapsed &&
      !active &&
      "border border-dashed border-[#6E5BFF88] bg-[#6E5BFF1F] font-extrabold text-white",
    create &&
      !collapsed &&
      active &&
      "bg-[rgba(255,255,255,.08)] font-bold text-white",
    create && collapsed && "bg-[#6E5BFF] text-white",
  );

  const inner = (
    <>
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
        <NavIcon name={item.icon} className={cn("h-5 w-5 shrink-0", active ? "text-[#C9C2FF]" : "text-current")} />
      ) : null}
      {!collapsed ? (
        <span className={cn("min-w-0 flex-1", create ? "whitespace-nowrap" : "truncate")}>{item.label}</span>
      ) : null}
      {!collapsed && item.lock ? (
        <Lock className="h-3.5 w-3.5 shrink-0 text-white/50" aria-label="Inclus dans l’abonnement" />
      ) : null}
      {!collapsed ? <CountPill count={count} reserved={!countsReady && Boolean(item.countKey)} /> : null}
      {collapsed && item.lock ? (
        <Lock className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5 text-white/70" aria-hidden />
      ) : null}
      {collapsed && count && count.value > 0 && count.tone !== "volume" ? (
        <span
          className="absolute right-1 top-1 h-2 w-2 rounded-full"
          style={{ background: COUNT_COLORS[count.tone] }}
        />
      ) : null}
    </>
  );

  const href = navHrefWithSaasLock(item.href, item.lock);

  if (item.soon || !item.href) {
    const disabled = (
      <span title="Bientôt disponible" className={cn(className, "cursor-not-allowed text-[#5C657F]")}>
        {inner}
      </span>
    );
    return collapsed ? <SidebarTooltip label={`${item.label} · bientôt`}>{disabled}</SidebarTooltip> : disabled;
  }

  const link = item.hardNav ? (
    <a href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={className}>
      {inner}
    </a>
  ) : (
    <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={className}>
      {inner}
    </Link>
  );

  if (!collapsed) return link;
  return <SidebarTooltip label={tooltip}>{link}</SidebarTooltip>;
}
