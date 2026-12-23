"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { CommandPalette } from "@/components/app-sidebar/command-palette";
import { ProfileMenu } from "@/components/app-sidebar/profile-menu";
import { SidebarGroup } from "@/components/app-sidebar/sidebar-group";
import { SidebarHeader } from "@/components/app-sidebar/sidebar-header";
import { SidebarItem } from "@/components/app-sidebar/sidebar-item";
import { SidebarSearch } from "@/components/app-sidebar/sidebar-search";
import { SidebarTheme } from "@/components/app-sidebar/sidebar-theme";
import {
  flattenNavItems,
  groupContainsActive,
  themeContainsActive,
  urgentSumForItems,
} from "@/lib/nav/match";
import { SAAS_SUBSCRIBE_HREF } from "@/lib/entreprise/saas-access";
import { readJsonStorage, writeJsonStorage } from "@/lib/nav/storage";
import type { NavCounts, NavEntryConfig, SidebarSpaceConfig } from "@/lib/nav/types";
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
  appearance = "solid",
  trialHint = null,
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
  appearance?: "solid" | "glass" | "night";
  trialHint?: { days: number; href: string } | null;
}) {
  const pathname = usePathname() || "";
  const search = useSearchParams()?.toString() ?? "";
  const themeKey = `byound.app-sidebar.themes.${config.space}`;
  const groupKey = `byound.app-sidebar.groups.${config.space}`;
  const [openThemes, setOpenThemes] = useState<Record<string, boolean>>({});
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [palette, setPalette] = useState(false);

  const themeIds = useMemo(() => collectThemeIds(config.entries), [config.entries]);
  const groupIds = useMemo(
    () => config.entries.filter((entry) => entry.type === "group").map((entry) => entry.id),
    [config.entries],
  );

  useEffect(() => {
    const stored = readJsonStorage<Record<string, boolean>>(themeKey, {});
    const next: Record<string, boolean> = {};
    for (const id of themeIds) next[id] = stored[id] ?? true;
    setOpenThemes(next);
  }, [themeKey, themeIds.join("|")]);

  useEffect(() => {
    const stored = readJsonStorage<Record<string, boolean>>(groupKey, {});
    const next: Record<string, boolean> = {};
    for (const entry of config.entries) {
      if (entry.type !== "group") continue;
      next[entry.id] = stored[entry.id] ?? entry.defaultOpen !== false;
    }
    setOpenGroups(next);
  }, [groupKey, groupIds.join("|")]);

  useEffect(() => {
    for (const entry of config.entries) {
      if (entry.type === "theme") {
        if (themeContainsActive(entry.theme.items, pathname, search)) {
          setOpenThemes((prev) => (prev[entry.theme.id] ? prev : { ...prev, [entry.theme.id]: true }));
        }
      }
      if (entry.type === "group") {
        if (groupContainsActive(entry.children, pathname, search)) {
          setOpenGroups((prev) => (prev[entry.id] ? prev : { ...prev, [entry.id]: true }));
        }
        for (const child of entry.children) {
          if (child.type === "theme" && themeContainsActive(child.theme.items, pathname, search)) {
            setOpenThemes((prev) => (prev[child.theme.id] ? prev : { ...prev, [child.theme.id]: true }));
          }
        }
      }
    }
  }, [pathname, search, config.entries]);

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

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      writeJsonStorage(groupKey, next);
      return next;
    });
  };

  const pages = flattenNavItems(config.entries).map((item) => ({
    id: `page-${item.id}`,
    group: "pages" as const,
    label: item.label,
    href: item.lock ? SAAS_SUBSCRIBE_HREF : item.href,
  }));

  const renderEntry = (entry: NavEntryConfig) => {
    if (entry.type === "spacer") {
      return <div key={entry.id} className={entry.className ?? "h-3 shrink-0"} aria-hidden />;
    }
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
            countKey: entry.countKey,
            query: entry.query,
            alsoPrefix: entry.alsoPrefix,
            excludePrefix: entry.excludePrefix,
            hardNav: entry.hardNav,
            lock: entry.lock,
          }}
          pathname={pathname}
          collapsed={collapsed}
          count={entry.countKey ? counts[entry.countKey] : undefined}
          countsReady={countsReady}
          onNavigate={onNavigate}
        />
      );
    }
    if (entry.type === "theme") {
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
    }
    const childItems = flattenNavItems(entry.children);
    return (
      <SidebarGroup
        key={entry.id}
        id={entry.id}
        title={entry.title}
        open={openGroups[entry.id] ?? true}
        onToggle={() => toggleGroup(entry.id)}
        urgentSum={urgentSumForItems(childItems, counts)}
        collapsed={collapsed}
      >
        {entry.children.map((child) => renderEntry(child))}
      </SidebarGroup>
    );
  };

  return (
    <>
      <aside
        className={cn(
          "relative flex h-full flex-col overflow-visible",
          appearance === "night" ? "border border-white/[0.08]" : "border border-[#FFFFFF10]",
          collapsed ? "w-[68px] px-2 py-3" : "w-[252px] px-3 py-4",
        )}
        style={
          appearance === "night"
            ? {
                borderRadius: 26,
                background: "rgba(255,255,255,0.045)",
                border: "1px solid rgba(255,255,255,0.08)",
                boxShadow: "none",
              }
            : {
                borderRadius: 26,
                background:
                  appearance === "glass"
                    ? "rgba(10, 10, 16, 0.38)"
                    : "linear-gradient(180deg, #151B3D, #0E1230)",
                backdropFilter: appearance === "glass" ? "blur(28px) saturate(1.35)" : undefined,
                WebkitBackdropFilter: appearance === "glass" ? "blur(28px) saturate(1.35)" : undefined,
                boxShadow:
                  appearance === "glass"
                    ? "inset 0 1px 0 rgba(255,255,255,0.18), 0 24px 48px rgba(0,0,0,0.28)"
                    : "inset 0 1px 0 #FFFFFF14, 0 30px 60px #00000066",
              }
        }
      >
        <SidebarHeader
          name={config.header?.title || orgName}
          logoUrl={orgLogo}
          collapsed={collapsed}
          onToggleCollapsed={() => onCollapsedChange(!collapsed)}
          hideToggle={lockExpanded}
          variant={config.header?.variant || "org"}
          subtitle={config.header?.subtitle}
        />
        <div className="mt-3">
          <SidebarSearch
            placeholder={config.searchPlaceholder}
            collapsed={collapsed}
            onOpen={() => setPalette(true)}
          />
        </div>
        {trialHint ? (
          collapsed ? (
            <a
              href={trialHint.href}
              onClick={onNavigate}
              className="mt-3 flex h-10 items-center justify-center rounded-[12px] bg-white/10 text-[11px] font-extrabold text-white"
              title={`Essai · ${trialHint.days} j`}
            >
              {trialHint.days}j
            </a>
          ) : (
            <a
              href={trialHint.href}
              onClick={onNavigate}
              className="mt-3 block rounded-[14px] bg-white/[0.09] px-3 py-2.5"
            >
              <p className="text-[12px] font-extrabold text-white">Essai · {trialHint.days}&nbsp;j</p>
              <p className="mt-0.5 text-[11px] font-semibold text-[#C9C2FF]">Voir les offres</p>
            </a>
          )
        ) : null}
        <nav
          className="mt-3 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto [scrollbar-width:thin]"
          aria-label="Navigation"
        >
          {config.entries.map((entry) => renderEntry(entry))}
        </nav>
        {!collapsed && config.requestCta ? (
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
      <CommandPalette
        open={palette}
        onClose={() => setPalette(false)}
        space={config.space}
        pages={pages}
        actions={config.commandActions}
        placeholder={config.commandPlaceholder}
      />
    </>
  );
}

function collectThemeIds(entries: NavEntryConfig[]): string[] {
  const ids: string[] = [];
  for (const entry of entries) {
    if (entry.type === "theme") ids.push(entry.theme.id);
    if (entry.type === "group") ids.push(...collectThemeIds(entry.children));
  }
  return ids;
}
