"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { SidebarTooltip } from "@/components/app-sidebar/sidebar-tooltip";
import { cn } from "@/lib/utils";

export function SidebarHeader({
  name,
  logoUrl,
  collapsed,
  onToggleCollapsed,
  hideToggle = false,
  variant = "org",
  subtitle,
}: {
  name: string;
  logoUrl?: string | null;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  hideToggle?: boolean;
  variant?: "org" | "control";
  subtitle?: string;
}) {
  const initials = name.replace(/[^A-Za-zÀ-ÿ]/g, "").slice(0, 2).toUpperCase() || "BY";
  const mark =
    variant === "control" ? (
      <div
        className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] text-[15px] font-extrabold text-white"
        style={{ background: "linear-gradient(180deg, #8B7BFF, #5B48E8)" }}
      >
        B
      </div>
    ) : (
      <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-white text-[12px] font-extrabold text-[#0E1230]">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="" className="h-full w-full object-contain p-0.5" />
        ) : (
          initials
        )}
      </div>
    );

  return (
    <div className={cn("flex items-center gap-2.5", collapsed && "flex-col")}>
      {mark}
      {!collapsed ? (
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-extrabold leading-tight text-white">{name}</p>
          <p className="text-[11px] text-[#C9CEEA]">{subtitle || (variant === "control" ? "Super admin" : "Propulsé par Byound")}</p>
        </div>
      ) : null}
      {hideToggle ? null : (
        <SidebarTooltip label={collapsed ? "Déplier le menu" : "Replier le menu"}>
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? "Déplier le menu" : "Replier le menu"}
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/70 outline-none hover:bg-white/5 hover:text-white focus-visible:ring-2 focus-visible:ring-[#6E5BFF]",
              collapsed && "absolute -right-3 top-8 z-10 bg-[rgba(255,255,255,0.045)]",
            )}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </SidebarTooltip>
      )}
    </div>
  );
}
