"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Manrope } from "next/font/google";
import type { LucideIcon } from "lucide-react";
import {
  Award,
  CalendarDays,
  ChevronDown,
  Euro,
  BookOpen,
  FileText,
  FolderCog,
  HeartHandshake,
  Receipt,
  Users,
  HelpCircle,
  LayoutDashboard,
  Menu,
  Settings,
  User2,
  X,
} from "lucide-react";

import { ExpertAppleInbox } from "@/components/expert/expert-apple-inbox";
import { SurfaceButton, useSurface } from "@/components/theme/surface-toggle";

import type { ExpertMembership, ExpertPole } from "@/lib/expert/pole-model";
import { praticienPaths } from "@/lib/care/dashboard-paths";
import { setDashboardSpace } from "@/lib/dashboard/space";
import { cn } from "@/lib/utils";

const manrope = Manrope({ subsets: ["latin"] });

type NavChild = { label: string; href: string };

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  external?: boolean;
  locked?: boolean;
  badge?: number;
  children?: NavChild[];
};

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A9AEFF]";

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "E") + (parts[1]?.[0] ?? "")).toUpperCase();
}

function NavLinks({
  items,
  onNavigate,
  praticien = false,
}: {
  items: NavItem[];
  onNavigate?: () => void;
  praticien?: boolean;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  useEffect(() => {
    setCollapsed({});
  }, [pathname]);

  return (
    <nav aria-label="Navigation expert" className="flex flex-col gap-1">
      {items.map((item) => {
        const Icon = item.icon;
        const childActive = item.children?.some((child) => pathname === child.href || pathname.startsWith(`${child.href}/`));
        const menuOpen =
          Boolean(item.children?.length) && (collapsed[item.label] === undefined ? Boolean(childActive) : !collapsed[item.label]);
        const isHome = item.href === "/dashboard/expert" || item.href === praticienPaths.home;
        const active =
          !item.external &&
          (isHome
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`) || Boolean(childActive));
        const className = cn(
          "flex h-11 w-full items-center gap-3 rounded-full px-4 text-sm font-semibold",
          focusRing,
          active
            ? praticien
              ? "bg-[var(--care-accent,#E9B8C2)] font-extrabold text-[var(--care-on-accent,#2A1D24)]"
              : "bg-[#F4F5F7] font-extrabold text-[#07080B]"
            : praticien
              ? "text-[#F4EEF1] hover:bg-white/[0.04]"
              : "text-[#DADDE4] hover:bg-[#12141A]",
        );
        const badge =
          item.badge && item.badge > 0 ? (
            <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-extrabold ${praticien ? "bg-[var(--care-accent,#E9B8C2)] text-[var(--care-on-accent,#2A1D24)]" : "bg-[#7C83FF] text-[#070b1f]"}`}>
              {item.badge}
            </span>
          ) : null;
        if (item.locked) return null;
        const content = (
          <>
            <Icon className="h-4 w-4 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
            {item.children?.length ? (
              <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 opacity-70 transition-transform", menuOpen && "rotate-180")} aria-hidden />
            ) : null}
            {badge}
          </>
        );
        if (item.external) {
          return (
            <a key={item.label} href={item.href} className={className} onClick={onNavigate}>
              {content}
            </a>
          );
        }
        if (item.children?.length) {
          return (
            <div key={item.label}>
              <button
                type="button"
                className={className}
                aria-expanded={menuOpen}
                onClick={() =>
                  setCollapsed((current) => ({
                    ...current,
                    [item.label]: menuOpen,
                  }))
                }
              >
                {content}
              </button>
              {menuOpen ? (
                <div className="ml-6 mt-1 flex flex-col gap-0.5">
                  {item.children.map((child) => {
                    const open =
                      pathname === child.href ||
                      (child.href !== item.href && pathname.startsWith(`${child.href}/`));
                    return (
                      <Link
                        key={child.href}
                        href={child.href}
                        onClick={onNavigate}
                        className={cn(
                          "flex h-9 items-center rounded-full px-3 text-sm font-semibold",
                          focusRing,
                          open ? "bg-[#1E2130] text-[#F4F5F7]" : "text-[#9096A3] hover:text-[#DADDE4]",
                        )}
                      >
                        {child.label}
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        }
        return (
          <Link
            key={item.label}
            href={item.href}
            className={className}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
          >
            {content}
          </Link>
        );
      })}
    </nav>
  );
}

export function ExpertShell({
  children,
  name,
  certified,
  restricted,
  photoUrl,
  pole = "formation",
  memberships = [],
  managerPoles = [],
  variant = "expert",
}: {
  children: ReactNode;
  name: string;
  certified: boolean;
  restricted: boolean;
  photoUrl?: string | null;
  pole?: ExpertPole;
  memberships?: ExpertMembership[];
  managerPoles?: ExpertPole[];
  variant?: "expert" | "praticien";
}) {
  const pathname = usePathname();
  const surface = useSurface("byound-expert-surface", ".expert-theme", "expert-light");
  const [open, setOpen] = useState(false);
  const [counts, setCounts] = useState({ missions: 0, documents: 0 });
  const praticien = variant === "praticien";

  useEffect(() => {
    setDashboardSpace(praticien ? "praticien" : "expert");
  }, [praticien]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      void fetch("/api/expert/nav-counts", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (cancelled || !json) return;
          setCounts({
            missions: Number(json.missions) || 0,
            documents: Number(json.documents) || 0,
          });
        })
        .catch(() => undefined);
    };
    load();
    window.addEventListener("expert-nav-refresh", load);
    return () => {
      cancelled = true;
      window.removeEventListener("expert-nav-refresh", load);
    };
  }, [pathname]);

  const hasCare = memberships.some((item) => item.pole === "care" && item.status === "active");
  const careOnly = hasCare && !memberships.some((item) => item.pole === "formation" && item.status === "active");
  const items: NavItem[] = praticien
    ? [
        { label: "Tableau de bord", href: praticienPaths.home, icon: LayoutDashboard },
        { label: "Mon profil", href: praticienPaths.profile, icon: User2 },
        { label: "Agenda", href: praticienPaths.agenda, icon: CalendarDays, locked: restricted },
        { label: "Mes clients", href: praticienPaths.dossiers, icon: Users, locked: restricted },
        { label: "Facturation", href: praticienPaths.facturation, icon: Receipt, locked: restricted },
        { label: "Prestations", href: praticienPaths.prestations, icon: FileText, locked: restricted },
        {
          label: "Byound Care",
          href: praticienPaths.disponibilites,
          icon: HeartHandshake,
          locked: restricted,
          children: [
            { label: "Disponibilités", href: praticienPaths.disponibilites },
            { label: "Rendez-vous", href: praticienPaths.rendezVous },
          ],
        },
        { label: "Mes revenus", href: praticienPaths.revenus, icon: Euro, locked: restricted },
        {
          label: "Gestion admin",
          href: praticienPaths.tests,
          icon: FolderCog,
          badge: counts.documents,
          children: [{ label: "Byound tests", href: praticienPaths.tests }],
        },
      ]
    : [
        { label: "Tableau de bord", href: "/dashboard/expert", icon: LayoutDashboard },
        { label: "Mon profil", href: "/dashboard/expert/profile", icon: User2 },
        { label: "Agenda", href: "/dashboard/expert/agenda", icon: CalendarDays, locked: restricted },
        {
          label: "Mes missions",
          href: "/dashboard/expert/interventions",
          icon: BookOpen,
          badge: counts.missions,
        },
      ];
  if (!praticien && hasCare) {
    items.push({
      label: "Espace praticien",
      href: praticienPaths.home,
      icon: HeartHandshake,
    });
  }
  if (!praticien) {
    items.push({ label: "Mes revenus", href: "/dashboard/expert/revenus", icon: Euro, locked: restricted });
  }
  if (!praticien && !careOnly) {
    items.push(
      {
        label: "Formations",
        href: "/dashboard/expert/formations/proposer",
        icon: BookOpen,
        children: [
          { label: "Proposer une formation", href: "/dashboard/expert/formations/proposer" },
          { label: "Mes bilans", href: "/dashboard/expert/bilans" },
          { label: "Mes résultats", href: "/dashboard/expert/resultats" },
        ],
      },
      { label: "Byound Certified", href: "/dashboard/expert/certification", icon: Award },
    );
  } else if (!praticien) {
    items.push({
      label: "Proposer une formation",
      href: "/dashboard/expert/formations/proposer",
      icon: BookOpen,
    });
  }
  items.push({
    label: "Paramètres",
    href: praticien ? praticienPaths.settings : "/dashboard/expert/settings",
    icon: Settings,
    children: praticien
      ? [
          { label: "Compte", href: praticienPaths.settings },
          { label: "Réclamation", href: praticienPaths.reclamation },
          { label: "Signalement", href: praticienPaths.signalement },
        ]
      : [
          { label: "Compte", href: "/dashboard/expert/settings" },
          { label: "Réclamation", href: "/dashboard/expert/reclamation" },
          { label: "Signalement", href: "/dashboard/expert/signalement" },
        ],
  });

  const identity = (
    <div className="mb-5 flex items-center gap-3 px-2">
      {photoUrl ? (
        <Image src={photoUrl} alt="" width={44} height={44} unoptimized className="h-11 w-11 rounded-full object-cover" />
      ) : (
        <span className={`flex h-11 w-11 items-center justify-center rounded-full text-sm font-extrabold ${praticien ? "bg-[var(--care-accent,#E9B8C2)] text-[var(--care-on-accent,#2A1D24)]" : "bg-[#7C83FF] text-[#070b1f]"}`}>
          {initialsOf(name)}
        </span>
      )}
      <span className="min-w-0">
        <span className="block truncate text-sm font-extrabold text-[#F4F5F7]">{name}</span>
        {certified ? (
          <span className="block text-xs font-bold text-[#F2CF6B]">
            {praticien ? "Praticien Byound Care" : "Experte certifiée"}
          </span>
        ) : null}
      </span>
    </div>
  );

  const help = (
    <Link
      href="/dashboard/expert/support"
      className={cn("mt-4 flex items-center gap-3 rounded-[24px] bg-[#12141A] p-4", focusRing)}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1E2130] text-[#F4F5F7]">
        <HelpCircle className="h-4 w-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-extrabold text-[#F4F5F7]">Centre d&apos;aide</span>
        <span className="block text-xs text-[#B5BAC6]">Une question sur une mission ?</span>
      </span>
    </Link>
  );

  const brand = (
    <div className="mb-6 flex items-center gap-3 px-2">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F4F5F7] text-xs font-extrabold text-[#07080B]">
        BY
      </span>
      <span>
        <span className="block text-sm font-extrabold leading-tight text-[#F4F5F7]">Byound</span>
        <span className="block text-xs text-[#9096A3]">{praticien ? "Espace praticien" : "Espace expert"}</span>
      </span>
    </div>
  );

  return (
    <div className={cn(manrope.className, "expert-canvas min-h-screen bg-[#070b1f] text-[#F4F5F7]")}>
      <ExpertAppleInbox />
      <div className="flex min-h-screen">
        <aside className="expert-canvas hidden w-[248px] shrink-0 flex-col border-r border-[#1E2130] bg-[#070b1f] px-3 py-6 md:flex">
          {brand}
          <div className="mb-4 px-2">
            <SurfaceButton light={surface.light} onClick={surface.toggle} />
          </div>
          {identity}
          {managerPoles.length > 0 ? (
            <Link href="/dashboard/expert/appartenances" className={cn("mb-3 block rounded-full px-4 py-2 text-sm font-semibold text-[#A9AEFF]", focusRing)}>
              Appartenances
            </Link>
          ) : null}
          <div className="min-h-0 flex-1 overflow-y-auto">
            <NavLinks items={items} praticien={praticien} />
          </div>
          {help}
        </aside>
        <div className="min-w-0 flex-1">
          <header className="expert-canvas sticky top-0 z-30 flex items-center justify-between border-b border-[#1E2130] bg-[#070b1f] px-4 py-3 md:hidden">
            <Link href={praticien ? praticienPaths.home : "/dashboard/expert"} className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F4F5F7] text-xs font-extrabold text-[#07080B]">
                BY
              </span>
              <span className="text-sm font-extrabold">{praticien ? "Espace praticien" : "Espace expert"}</span>
            </Link>
            <div className="flex items-center gap-2">
              <SurfaceButton light={surface.light} onClick={surface.toggle} />
            <button
              type="button"
              className={cn("rounded-full bg-[#12141A] p-2 text-[#F4F5F7]", focusRing)}
              onClick={() => setOpen(true)}
              aria-label="Ouvrir le menu"
              aria-expanded={open}
            >
              <Menu className="h-5 w-5" />
            </button>
            </div>
          </header>
          <div className="min-w-0">{children}</div>
        </div>
      </div>
      {open ? (
        <div className="fixed inset-0 z-40 bg-black/60 md:hidden" onClick={() => setOpen(false)}>
          <aside
            className="expert-canvas flex h-full w-[min(88vw,320px)] flex-col bg-[#070b1f] px-3 py-5"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between px-2">
              <span className="text-sm font-extrabold">{praticien ? "Espace praticien" : "Espace expert"}</span>
              <button
                type="button"
                className={cn("rounded-full bg-[#12141A] p-2", focusRing)}
                onClick={() => setOpen(false)}
                aria-label="Fermer le menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {identity}
            {managerPoles.length > 0 ? (
              <Link href="/dashboard/expert/appartenances" className={cn("mb-3 block rounded-full px-4 py-2 text-sm font-semibold text-[#A9AEFF]", focusRing)} onClick={() => setOpen(false)}>
                Appartenances
              </Link>
            ) : null}
            <div className="min-h-0 flex-1 overflow-y-auto">
              <NavLinks items={items} praticien={praticien} onNavigate={() => setOpen(false)} />
            </div>
            {help}
          </aside>
        </div>
      ) : null}
    </div>
  );
}
