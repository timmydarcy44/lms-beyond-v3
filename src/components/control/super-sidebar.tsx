"use client";

import { useEffect, useMemo, useState } from "react";
import { AppSidebar } from "@/components/app-sidebar/app-sidebar";
import { buildSuperNav, SUPER_NAV_STORAGE_COLLAPSED } from "@/lib/nav/nav.super";
import { readJsonStorage, writeJsonStorage } from "@/lib/nav/storage";
import type { NavCounts } from "@/lib/nav/types";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

function initialsOf(name: string, email: string) {
  const source = name.trim() || email;
  const parts = source.split(/[\s@.]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "B") + (parts[1]?.[0] ?? "")).toUpperCase();
}

function useSuperNavCounts() {
  const [counts, setCounts] = useState<NavCounts>({});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const load = () => {
      fetch("/api/nav-counts?space=super", { credentials: "include" })
        .then(async (res) => {
          const json = (await res.json()) as { counts?: NavCounts };
          if (!cancelled) {
            setCounts(json.counts ?? {});
            setReady(true);
          }
        })
        .catch(() => {
          if (!cancelled) setReady(true);
        });
    };
    load();
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    window.addEventListener("formation-incoming-changed", onFocus);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("formation-incoming-changed", onFocus);
    };
  }, []);
  return { counts, ready };
}

export function SuperSidebar({
  collapsed,
  onCollapsedChange,
  userName,
  userEmail,
  showHandicap,
  showCare,
  onNavigate,
  lockExpanded,
}: {
  collapsed: boolean;
  onCollapsedChange: (value: boolean) => void;
  userName: string;
  userEmail: string;
  showHandicap: boolean;
  showCare: boolean;
  onNavigate?: () => void;
  lockExpanded?: boolean;
}) {
  const { counts, ready } = useSuperNavCounts();
  const config = useMemo(() => buildSuperNav({ showHandicap, showCare }), [showHandicap, showCare]);
  const name = userName.trim() || "Compte";
  const signOut = async () => {
    const supabase = createSupabaseBrowserClient();
    await supabase?.auth.signOut();
    window.location.href = "/login";
  };

  return (
    <AppSidebar
      config={config}
      counts={counts}
      countsReady={ready}
      collapsed={collapsed}
      onCollapsedChange={onCollapsedChange}
      orgName="Byound Control"
      profile={{
        name,
        role: "Super admin",
        initials: initialsOf(name, userEmail),
      }}
      onSignOut={() => void signOut()}
      onNavigate={onNavigate}
      lockExpanded={lockExpanded}
    />
  );
}

export function useSuperCollapsed() {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    setCollapsed(readJsonStorage(SUPER_NAV_STORAGE_COLLAPSED, false));
  }, []);
  const set = (value: boolean) => {
    setCollapsed(value);
    writeJsonStorage(SUPER_NAV_STORAGE_COLLAPSED, value);
  };
  return [collapsed, set] as const;
}
