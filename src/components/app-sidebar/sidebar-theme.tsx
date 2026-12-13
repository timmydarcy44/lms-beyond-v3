"use client";

import Link from "next/link";
import { ChevronDown, Lock } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { SAAS_SUBSCRIBE_HREF } from "@/lib/entreprise/saas-access";
import { CountPill, SidebarItem } from "@/components/app-sidebar/sidebar-item";
import { SidebarFlyout } from "@/components/app-sidebar/sidebar-flyout";
import { NavIcon } from "@/components/app-sidebar/nav-icons";
import { themeContainsActive, urgentSumForItems } from "@/lib/nav/match";
import type { NavCount, NavThemeConfig } from "@/lib/nav/types";
import { cn } from "@/lib/utils";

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
  const search = useSearchParams()?.toString() ?? "";
  const panelId = `sidebar-theme-${theme.id}`;
  const urgentSum = urgentSumForItems(theme.items, counts);
  const active = themeContainsActive(theme.items, pathname, search);
  const mark = theme.dot ? (
    <span className="inline-flex h-5 w-5 items-center justify-center" aria-hidden>
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: theme.dot }} />
    </span>
  ) : (
    <NavIcon name={theme.icon || "layout-dashboard"} className={cn("h-5 w-5", active && "text-[#C9C2FF]")} />
  );

  if (collapsed) {
    const create = theme.items.find((item) => item.accent === "create");
    return (
      <div className="flex flex-col items-center gap-1 py-0.5">
        <div className="h-px w-8 bg-white/10" />
        <SidebarFlyout
          label={theme.label}
          items={theme.items.filter((item) => item.accent !== "create")}
          pathname={pathname}
          search={search}
          counts={counts}
          countsReady={countsReady}
          onNavigate={onNavigate}
          trigger={
            <button
              type="button"
              aria-expanded={false}
              aria-haspopup="menu"
              className="relative flex h-[34px] w-10 items-center justify-center rounded-[11px] text-white/75 outline-none hover:bg-white/5 hover:text-white focus-visible:ring-2 focus-visible:ring-[#6E5BFF]"
            >
              {mark}
              {theme.lock ? <Lock className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5 text-white/70" /> : null}
              {urgentSum > 0 ? (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#FF6B7D]" />
              ) : null}
            </button>
          }
        />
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

  const rowClass =
    "flex h-[34px] w-full items-center gap-2 rounded-[11px] px-2 text-left text-[13.5px] font-extrabold text-white outline-none transition duration-200 hover:bg-white/[0.04] focus-visible:ring-2 focus-visible:ring-[#6E5BFF] motion-reduce:transition-none";

  return (
    <div>
      {theme.lock ? (
        <div className={rowClass}>
          <Link href={SAAS_SUBSCRIBE_HREF} className="flex min-w-0 flex-1 items-center gap-2 outline-none">
            {mark}
            <span className="min-w-0 flex-1 truncate">{theme.label}</span>
            <Lock className="h-3.5 w-3.5 shrink-0 text-white/55" aria-label="Inclus dans l’abonnement" />
          </Link>
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={`Ouvrir ${theme.label}`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] outline-none hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-[#6E5BFF]"
          >
            {!open && urgentSum > 0 ? <CountPill count={{ value: urgentSum, tone: "urgent" }} /> : null}
            <ChevronDown
              className={cn(
                "h-4 w-4 text-white/50 transition-transform duration-200 motion-reduce:transition-none",
                open && "rotate-180",
              )}
            />
          </button>
        </div>
      ) : (
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className={rowClass}
      >
        {mark}
        <span className="min-w-0 flex-1 truncate">{theme.label}</span>
        {!open && urgentSum > 0 ? <CountPill count={{ value: urgentSum, tone: "urgent" }} /> : null}
        <ChevronDown
          className={cn(
            "h-4 w-4 text-white/50 transition-transform duration-200 motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>
      )}
      <div
        id={panelId}
        className={cn("grid motion-reduce:transition-none", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}
        style={{ transition: "grid-template-rows 200ms ease" }}
      >
        <div className="overflow-hidden">
          <div className="ml-5 space-y-0.5 border-l border-[#2A3360] py-1 pl-3">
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
    </div>
  );
}
