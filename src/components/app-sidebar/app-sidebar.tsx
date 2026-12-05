"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { CommandPalette } from "@/components/app-sidebar/command-palette";
import { ProfileMenu } from "@/components/app-sidebar/profile-menu";
import { isItemActive, SidebarItem } from "@/components/app-sidebar/sidebar-item";
import { SidebarHeader } from "@/components/app-sidebar/sidebar-header";
import { SidebarSearch } from "@/components/app-sidebar/sidebar-search";
import { SidebarTheme } from "@/components/app-sidebar/sidebar-theme";
import { readJsonStorage, writeJsonStorage } from "@/lib/nav/storage";
import type { NavCounts, SidebarSpaceConfig } from "@/lib/nav/types";
import { cn } from "@/lib/utils";

export function AppSidebar({
  config,
  counts,
  countsReady,
  collapsed,
  onCollapsedChange,
  orgName,
  orgLogo,
  profile,
  onSignOut,
  onNavigate,
  lockExpanded = false,
}: {
  config: SidebarSpaceConfig;
  counts: NavCounts;
  countsReady: boolean;
  collapsed: boolean;
  onCollapsedChange: (value: boolean) => void;
  orgName: string;
  orgLogo?: string | null;
  profile: { name: string; role: string; initials: string; avatarUrl?: string | null };
  onSignOut: () => void;
  onNavigate?: () => void;
  lockExpanded?: boolean;
}) {
  const pathname = usePathname() || "";
  const themeKey = `byound.app-sidebar.themes.${config.space}`;
  const [openThemes, setOpenThemes] = useState<Record<string, boolean>>({});
  const [palette, setPalette] = useState(false);

  const themeIds = useMemo(
    () => config.entries.filter((entry) => entry.type === "theme").map((entry) => entry.theme.id),
    [config.entries],
  );

  useEffect(() => {
    const stored = readJsonStorage<Record<string, boolean>>(themeKey, {});
    const next: Record<string, boolean> = {};
    for (const id of themeIds) next[id] = stored[id] ?? true;
    setOpenThemes(next);
  }, [themeKey, themeIds.join("|")]);

  useEffect(() => {
    for (const entry of config.entries) {
      if (entry.type !== "theme") continue;
      const containsActive = entry.theme.items.some((item) => isItemActive(pathname, item.href, item.match));
      if (containsActive) {
        setOpenThemes((prev) => (prev[entry.theme.id] ? prev : { ...prev, [entry.theme.id]: true }));
      }
    }
  }, [pathname, config.entries]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPalette(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleTheme = (id: string) => {
    setOpenThemes((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      writeJsonStorage(themeKey, next);
      return next;
    });
  };

  return (
    <>
      <aside
        className={cn(
          "relative flex h-full flex-col overflow-visible border border-white/10",
          collapsed ? "w-[68px] px-2 py-3" : "w-[252px] px-3 py-4",
        )}
        style={{
          borderRadius: 26,
          background: "linear-gradient(180deg, #151B3D, #0E1230)",
          boxShadow: "inset 0 1px 0 #FFFFFF14, 0 24px 60px #0E123040",
        }}
      >
        <SidebarHeader
          name={orgName}
          logoUrl={orgLogo}
          collapsed={collapsed}
          onToggleCollapsed={() => onCollapsedChange(!collapsed)}
          hideToggle={lockExpanded}
        />
        <div className="mt-3">
          <SidebarSearch
            placeholder={config.searchPlaceholder}
            collapsed={collapsed}
            onOpen={() => setPalette(true)}
          />
        </div>
        <nav
          className="mt-3 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto [scrollbar-width:thin]"
          aria-label="Navigation"
        >
          {config.entries.map((entry) => {
            if (entry.type === "link") {
              return (
                <SidebarItem
                  key={entry.id}
                  item={{
                    id: entry.id,
                    label: entry.label,
                    href: entry.href,
                    match: entry.match,
                    icon: entry.icon,
                  }}
                  pathname={pathname}
                  collapsed={collapsed}
                  countsReady={countsReady}
                  onNavigate={onNavigate}
                />
              );
            }
            return (
              <SidebarTheme
                key={entry.theme.id}
                theme={entry.theme}
                pathname={pathname}
                open={openThemes[entry.theme.id] ?? true}
                onToggle={() => toggleTheme(entry.theme.id)}
                collapsed={collapsed}
                counts={counts}
                countsReady={countsReady}
                onNavigate={onNavigate}
              />
            );
          })}
        </nav>
        {!collapsed ? (
          <a
            href={config.requestCta.href}
            onClick={onNavigate}
            className="mt-3 block rounded-[14px] border border-[#6E5BFF44] bg-[linear-gradient(180deg,#2A1F66_0%,#1A1548_100%)] px-3 py-3"
          >
            <p className="text-[12px] font-extrabold leading-snug text-white">{config.requestCta.title}</p>
            <p className="mt-1 text-[12px] font-semibold text-[#C9C2FF]">{config.requestCta.linkLabel}</p>
          </a>
        ) : null}
        <div className="mt-3">
          <ProfileMenu
            name={profile.name}
            role={profile.role}
            initials={profile.initials}
            avatarUrl={profile.avatarUrl}
            links={config.profileLinks}
            collapsed={collapsed}
            onSignOut={onSignOut}
          />
        </div>
      </aside>
      <CommandPalette open={palette} onClose={() => setPalette(false)} space={config.space} />
    </>
  );
}
