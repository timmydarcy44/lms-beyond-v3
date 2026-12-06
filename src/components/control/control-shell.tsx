"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Manrope } from "next/font/google";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, MessageSquare, Plus } from "lucide-react";
import { AiAssistant } from "@/components/crm/ai-assistant";
import { AiAssistantProvider, useAiAssistant } from "@/components/crm/ai-assistant-provider";
import { StaffActionReminderBanner } from "@/components/control/staff-action-reminder-banner";
import { SuperSidebar, useSuperCollapsed } from "@/components/control/super-sidebar";
import { AlertsBadge } from "@/components/super-admin/alerts-badge";
import { useSurface } from "@/components/theme/surface-toggle";
import { CONTROL_CREATE_LINKS, type ControlNavCounts } from "@/lib/control/nav";
import { CONTENTIN_EMAIL, SUPER_SPACE_COOKIE } from "@/lib/utils/contentin-theme";

function setSuperSpaceCookie(space: "byound" | "jessica") {
  try {
    document.cookie = `${SUPER_SPACE_COOKIE}=${space}; Path=/; Max-Age=31536000; SameSite=Lax`;
  } catch {
    /* ignore */
  }
}

const manrope = Manrope({ subsets: ["latin"], display: "swap" });

function initials(name: string, email: string) {
  const source = name.trim() || email;
  const parts = source.split(/[\s@.]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "B") + (parts[1]?.[0] ?? "")).toUpperCase();
}

function ControlFrame({
  userName,
  userEmail,
  showHandicap,
  showCare,
  children,
}: {
  counts?: ControlNavCounts;
  userName: string;
  userEmail: string;
  showHandicap: boolean;
  showCare: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const { toggle } = useAiAssistant();
  const surface = useSurface("byound-super-surface", ".super-theme", "super-light");
  const [mobileNav, setMobileNav] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [collapsed, setCollapsed] = useSuperCollapsed();

  const isContentin = userEmail.trim().toLowerCase() === CONTENTIN_EMAIL;
  const formationTester = /^\/super\/lms\/formations\/[^/]+\/tester(?:\/|$)/.test(pathname);
  const formationBuilder = /^\/super\/lms\/formations\/.+/.test(pathname) && !formationTester;
  const offset = collapsed ? 92 : 276;

  useEffect(() => {
    document.documentElement.style.setProperty("--super-sidebar-offset", `${offset}px`);
    return () => document.documentElement.style.removeProperty("--super-sidebar-offset");
  }, [offset]);

  if (formationTester) {
    return <div className={`${manrope.className} min-h-screen bg-black text-white`}>{children}</div>;
  }

  if (formationBuilder) {
    return <div className={`${manrope.className} min-h-screen bg-[#F4F4F1] text-[#07080B]`}>{children}</div>;
  }

  return (
    <div className={`${manrope.className} control-shell min-h-screen max-w-[100vw] overflow-x-clip bg-[#0A0F1E] text-white`}>
      <aside className="fixed z-40 hidden lg:block" style={{ left: 12, top: 12, bottom: 12 }}>
        <SuperSidebar
          collapsed={collapsed}
          onCollapsedChange={setCollapsed}
          userName={userName}
          userEmail={userEmail}
          showHandicap={showHandicap}
          showCare={showCare}
        />
      </aside>
      {mobileNav ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" className="absolute inset-0 bg-black/50" aria-label="Fermer le menu" onClick={() => setMobileNav(false)} />
          <aside className="relative h-full p-3" style={{ width: "min(280px, 92vw)" }}>
            <SuperSidebar
              collapsed={false}
              onCollapsedChange={() => undefined}
              userName={userName}
              userEmail={userEmail}
              showHandicap={showHandicap}
              showCare={showCare}
              onNavigate={() => setMobileNav(false)}
              lockExpanded
            />
          </aside>
        </div>
      ) : null}
      <div className="min-w-0 max-w-full lg:pl-[var(--super-sidebar-offset,276px)]">
        <div className="min-w-0 max-w-full">
        <header className="sticky top-0 z-30 flex h-[60px] items-center justify-end gap-2 border-b border-[#1A2340] bg-[#0A0F1E]/95 px-3 sm:h-[68px] sm:gap-3 sm:px-4">
          <button
            type="button"
            className="mr-auto shrink-0 rounded-lg border border-[#26304F] px-2 py-1 text-sm lg:hidden"
            onClick={() => setMobileNav(true)}
          >
            Menu
          </button>
          {isContentin ? (
            <Link
              href="/super/jessica-dashboard"
              onClick={() => setSuperSpaceCookie("jessica")}
              className="hidden h-10 shrink-0 items-center rounded-full border border-[#26304F] px-3 text-sm font-semibold text-[#C9D2E8] hover:bg-[#111831] sm:inline-flex"
              title="Retour au cabinet Jessica"
            >
              Cabinet
            </Link>
          ) : null}
          <button
            type="button"
            onClick={toggle}
            className="hidden h-10 shrink-0 items-center gap-2 rounded-full bg-[#6E5BFF] px-4 text-sm font-semibold text-white md:inline-flex"
          >
            ✦ Assistant
          </button>
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setCreateOpen((value) => !value)}
              className="inline-flex h-10 items-center justify-center gap-1 rounded-full px-2.5 text-sm font-semibold sm:px-3"
              style={{ background: "#ffffff", color: "#12141C" }}
              aria-label="Créer"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Créer</span>
              <ChevronDown className="hidden h-3.5 w-3.5 sm:inline" />
            </button>
            {createOpen ? (
              <div className="absolute right-0 top-12 w-48 rounded-2xl border border-[#1A2340] bg-[#111831] p-1 shadow-2xl">
                {CONTROL_CREATE_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setCreateOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm text-white hover:bg-[#0B1122]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
          <div className="hidden shrink-0 sm:block">
            <AlertsBadge />
          </div>
          <Link
            href="/dashboard/student/community"
            title="Messages"
            className="hidden h-8 w-8 shrink-0 place-items-center rounded-full text-[#C9D2E8] hover:bg-[#111831] sm:grid"
          >
            <MessageSquare className="h-4 w-4" />
          </Link>
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setAccountOpen((value) => !value)}
              className="grid h-9 w-9 place-items-center rounded-full bg-[#6E5BFF] text-xs font-bold text-white"
              aria-label="Compte"
            >
              {initials(userName, userEmail)}
            </button>
            {accountOpen ? (
              <div className="absolute right-0 top-12 w-[min(16rem,calc(100vw-1.5rem))] rounded-2xl border border-[#1A2340] bg-[#111831] p-2 shadow-2xl">
                <p className="px-3 py-2 text-sm font-semibold text-white">{userName || "Compte"}</p>
                <p className="break-all px-3 pb-2 text-[12px] text-[#9AA3BD]">{userEmail}</p>
                <p className="px-3 pt-1 text-[12px] text-[#6C7593]">Apparence</p>
                <button
                  type="button"
                  onClick={surface.toggle}
                  className="block w-full rounded-xl px-3 py-2 text-left text-sm text-white hover:bg-[#0B1122]"
                >
                  {surface.light ? "Fond sombre" : "Fond blanc"}
                </button>
                <Link
                  href="/super/crm/cfa"
                  onClick={() => setAccountOpen(false)}
                  className="block rounded-xl px-3 py-2 text-sm text-white hover:bg-[#0B1122] sm:hidden"
                >
                  Alertes CFA
                </Link>
                <form action="/logout" method="POST">
                  <button type="submit" className="block w-full rounded-xl px-3 py-2 text-left text-sm text-white hover:bg-[#0B1122]">
                    Déconnexion
                  </button>
                </form>
              </div>
            ) : null}
          </div>
        </header>
        <StaffActionReminderBanner />
        <main className="min-w-0 max-w-full overflow-x-clip">{children}</main>
        </div>
      </div>
      <AiAssistant hideLauncher />
    </div>
  );
}

export function ControlShell(props: {
  counts: ControlNavCounts;
  userName: string;
  userEmail: string;
  showHandicap?: boolean;
  showCare?: boolean;
  children: ReactNode;
}) {
  return (
    <AiAssistantProvider>
      <ControlFrame
        userName={props.userName}
        userEmail={props.userEmail}
        showHandicap={props.showHandicap !== false}
        showCare={props.showCare !== false}
      >
        {props.children}
      </ControlFrame>
    </AiAssistantProvider>
  );
}
