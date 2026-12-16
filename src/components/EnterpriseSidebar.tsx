"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { AppSidebar } from "@/components/app-sidebar/app-sidebar";
import { useOptionalEnterpriseOverviewContext } from "@/components/enterprise/enterprise-overview-provider";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { readFormationOnlySession } from "@/lib/entreprise/formation-intent";
import {
  buildEntrepriseNav,
  ENTREPRISE_NAV_STORAGE_COLLAPSED,
  entrepriseRoleLabel,
} from "@/lib/nav/nav.entreprise";
import {
  isSaasTrialWindowOpen,
  shouldShowSaasTrialHint,
  orgHasSaasAccess,
  resolveSaasModules,
  saasAccessFromOrganisation,
  saasTrialCountdown,
  saasTrialEndsAtMs,
  SAAS_SUBSCRIBE_HREF,
} from "@/lib/entreprise/saas-access";
import { readJsonStorage, writeJsonStorage } from "@/lib/nav/storage";
import type { NavCounts } from "@/lib/nav/types";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type ViewerState = {
  prenom: string | null;
  nom: string | null;
  email: string | null;
  role?: string | null;
  role_type?: string | null;
};

let viewerInflight: Promise<ViewerState | null> | null = null;

export function invalidateEnterpriseViewerCache() {
  viewerInflight = null;
}

function fetchViewer(): Promise<ViewerState | null> {
  if (viewerInflight) return viewerInflight;
  viewerInflight = fetch("/api/dashboard/entreprise/viewer", { credentials: "include" })
    .then(async (res) => (res.ok ? ((await res.json()) as ViewerState) : null))
    .finally(() => {
      viewerInflight = null;
    });
  return viewerInflight;
}

type TutorNavLink = { id: string; firstName: string; lastName: string };

function loadTutorNav() {
  return fetch("/api/dashboard/entreprise/tuteurs", { credentials: "include" })
    .then(async (response) => {
      if (!response.ok) return { show: false, tutors: [] as TutorNavLink[] };
      const json = (await response.json()) as { hasApprentices?: boolean; tutors?: TutorNavLink[] };
      return { show: Boolean(json.hasApprentices), tutors: json.tutors ?? [] };
    })
    .catch(() => ({ show: false, tutors: [] as TutorNavLink[] }));
}

function useMediaMin(px: number) {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${px}px)`);
    const apply = () => setMatch(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [px]);
  return match;
}

function useNavCounts() {
  const [counts, setCounts] = useState<NavCounts>({});
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const load = () => {
      fetch("/api/nav-counts?space=entreprise", { credentials: "include" })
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
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onFocus);
    };
  }, []);
  return { counts, ready };
}

function useEnterpriseNavModel() {
  const overviewCtx = useOptionalEnterpriseOverviewContext();
  const overviewData = overviewCtx?.data;
  const [sessionOnly, setSessionOnly] = useState(false);
  const [viewer, setViewer] = useState<ViewerState>({ prenom: null, nom: null, email: null });
  const [tutors, setTutors] = useState<{ show: boolean; tutors: TutorNavLink[] }>({
    show: false,
    tutors: [],
  });
  const [pulseEnabled, setPulseEnabled] = useState(false);

  useEffect(() => {
    setSessionOnly(readFormationOnlySession());
  }, []);

  const formationOnly = Boolean(overviewData?.organisation?.formation_only) || sessionOnly;
  const saasAccessInput = saasAccessFromOrganisation(overviewData?.organisation, {
    super_admin_preview: overviewData?.super_admin_preview,
  });
  const saasModules = resolveSaasModules(saasAccessInput);
  const trialWindowOpen = isSaasTrialWindowOpen(saasAccessInput);
  const saasLocked =
    !formationOnly && Boolean(overviewData) && !orgHasSaasAccess(saasAccessInput);

  useEffect(() => {
    invalidateEnterpriseViewerCache();
    if (overviewData?.viewer) {
      setViewer({
        prenom: overviewData.viewer.prenom,
        nom: overviewData.viewer.nom,
        email: overviewData.viewer.email,
      });
    }
    void fetchViewer().then((row) => {
      if (row) setViewer(row);
    });
  }, [overviewData?.viewer]);

  useEffect(() => {
    if (formationOnly) {
      setTutors({ show: false, tutors: [] });
      return;
    }
    void loadTutorNav().then(setTutors);
  }, [formationOnly]);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/pulse/settings", { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { enabled?: boolean } | null) => {
        if (!cancelled) setPulseEnabled(Boolean(json?.enabled));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const trialHint = useMemo(() => {
    if (!overviewData?.organisation) return null;
    if (!shouldShowSaasTrialHint(saasAccessInput)) return null;
    const end = saasTrialEndsAtMs(saasAccessInput);
    if (end == null) return null;
    const countdown = saasTrialCountdown(end, Date.now());
    if (!countdown) return null;
    return { days: Math.max(1, countdown.days), href: SAAS_SUBSCRIBE_HREF };
  }, [overviewData?.organisation, saasAccessInput]);

  const config = useMemo(
    () =>
      buildEntrepriseNav({
        formationOnly,
        saasLocked: saasLocked || !saasModules.rh || !saasModules.learning || !saasModules.recruitment,
        saasModules,
        trialWindowOpen,
        hasApprentices: tutors.show,
        tutors: tutors.tutors,
        pulseEnabled,
      }),
    [formationOnly, saasLocked, saasModules, trialWindowOpen, tutors, pulseEnabled],
  );

  const orgName = overviewData?.organisation?.name?.trim() || "Mon organisation";
  const orgLogo = overviewData?.organisation?.logo_url || null;
  const displayName = [viewer.prenom, viewer.nom].filter(Boolean).join(" ").trim() || "Compte";
  const initials =
    `${(viewer.prenom ?? "").trim().slice(0, 1)}${(viewer.nom ?? "").trim().slice(0, 1)}`.toUpperCase() ||
    "·";
  const role = entrepriseRoleLabel(viewer.role, viewer.role_type);

  const signOut = async () => {
    const supabase = createSupabaseBrowserClient();
    await supabase?.auth.signOut();
    window.location.href = "/login?from=entreprise";
  };

  return {
    config,
    orgName,
    orgLogo,
    profile: { name: displayName, role, initials },
    signOut,
    trialHint,
  };
}

function SidebarFrame({
  collapsed,
  onCollapsedChange,
  onNavigate,
  lockExpanded,
}: {
  collapsed: boolean;
  onCollapsedChange: (value: boolean) => void;
  onNavigate?: () => void;
  lockExpanded?: boolean;
}) {
  const pathname = usePathname() || "";
  const glass = pathname === "/dashboard/entreprise/formations/demander";
  const model = useEnterpriseNavModel();
  const { counts, ready } = useNavCounts();
  return (
    <AppSidebar
      config={model.config}
      counts={counts}
      countsReady={ready}
      collapsed={collapsed}
      onCollapsedChange={onCollapsedChange}
      orgName={model.orgName}
      orgLogo={model.orgLogo}
      profile={model.profile}
      onSignOut={() => void model.signOut()}
      onNavigate={onNavigate}
      lockExpanded={lockExpanded}
      appearance={glass ? "glass" : "solid"}
      trialHint={model.trialHint}
    />
  );
}

export function EnterpriseMobileNav() {
  const [open, setOpen] = useState(false);
  const overviewCtx = useOptionalEnterpriseOverviewContext();
  const orgName = overviewCtx?.data?.organisation?.name?.trim() || "Mon organisation";

  return (
    <div className="sticky top-0 z-40 border-b border-white/10 bg-[#0E1230] px-4 py-3 min-[900px]:hidden">
      <div className="flex items-center justify-between gap-3">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 text-white"
              aria-label="Ouvrir le menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[min(100%,320px)] border-transparent bg-transparent p-3 text-white">
            <SheetHeader className="sr-only">
              <SheetTitle>{orgName}</SheetTitle>
            </SheetHeader>
            <div className="h-[calc(100vh-24px)]">
              <SidebarFrame
                collapsed={false}
                onCollapsedChange={() => undefined}
                onNavigate={() => setOpen(false)}
                lockExpanded
              />
            </div>
          </SheetContent>
        </Sheet>
        <p className="truncate text-sm font-semibold text-white">{orgName}</p>
        <div className="w-10" />
      </div>
    </div>
  );
}

export default function EnterpriseSidebar() {
  const wide = useMediaMin(1280);
  const desktop = useMediaMin(900);
  const [userCollapsed, setUserCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setUserCollapsed(readJsonStorage(ENTREPRISE_NAV_STORAGE_COLLAPSED, false));
  }, []);

  const collapsed = desktop && (!wide || userCollapsed);

  const setCollapsed = (value: boolean) => {
    setUserCollapsed(value);
    writeJsonStorage(ENTREPRISE_NAV_STORAGE_COLLAPSED, value);
  };

  const offset = collapsed ? 96 : 280;

  useEffect(() => {
    if (!desktop) {
      document.documentElement.style.removeProperty("--app-sidebar-offset");
      return;
    }
    document.documentElement.style.setProperty("--app-sidebar-offset", `${offset}px`);
    return () => document.documentElement.style.removeProperty("--app-sidebar-offset");
  }, [collapsed, desktop, offset]);

  if (!mounted) return null;

  return createPortal(
    <div className="fixed z-50 hidden min-[900px]:block" style={{ left: 14, top: 14, bottom: 14, transform: "none" }}>
      <SidebarFrame collapsed={collapsed} onCollapsedChange={setCollapsed} />
    </div>,
    document.body,
  );
}
