"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { GraduationCap, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { employeePulseNavVisible } from "@/lib/pulse/visibility";
import { SALARIE_NAV_ITEMS, type SalarieNavItem } from "@/lib/salarie/connect-nav";

export default function SidebarSalarie() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [isTutor, setIsTutor] = useState(false);
  const [pendingUpdates, setPendingUpdates] = useState(0);
  const [pulseNav, setPulseNav] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/dashboard/salarie/home", { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { isTutor?: boolean } | null) => {
        if (!cancelled) setIsTutor(Boolean(json?.isTutor));
      })
      .catch(() => {
        if (!cancelled) setIsTutor(false);
      });
    void fetch("/api/dashboard/salarie/objectifs", { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { pending_updates?: number } | null) => {
        if (!cancelled) setPendingUpdates(Number(json?.pending_updates ?? 0));
      })
      .catch(() => undefined);
    void fetch("/api/pulse/me", { credentials: "include", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { enabled?: boolean } | null) => {
        if (!cancelled) setPulseNav(employeePulseNavVisible({ enabled: Boolean(json?.enabled) }));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const items = useMemo(() => {
    const list: SalarieNavItem[] = [...SALARIE_NAV_ITEMS].filter(
      (item) => item.href !== "/dashboard/salarie/pulse" || pulseNav,
    );
    if (isTutor) {
      list.splice(1, 0, {
        label: "Espace tuteur",
        href: "/dashboard/tuteur",
        icon: GraduationCap,
      });
    }
    return list;
  }, [isTutor, pulseNav]);

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-3 py-4" aria-label="Navigation salarié">
      {items.map((item) => {
        const hrefPath = item.href.split("#")[0];
        const active =
          hrefPath === "/dashboard/salarie"
            ? pathname === hrefPath
            : pathname.startsWith(hrefPath);
        const Icon = item.icon;
        if (item.soon) {
          return (
            <div
              key={item.label}
              aria-disabled="true"
              className="flex h-11 items-center gap-3 rounded-full px-4 text-sm font-semibold text-[#6C7280]"
            >
              <Icon size={18} strokeWidth={1.75} />
              <span className="flex-1">{item.label}</span>
              <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#C9C2FF]">
                Prochainement
              </span>
            </div>
          );
        }
        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex h-11 items-center gap-3 rounded-full px-4 text-sm font-semibold text-[#B5BAC6]",
              active && "bg-[#6E5BFF] font-extrabold text-white",
            )}
          >
            <Icon size={18} strokeWidth={1.75} />
            <span className="flex-1">{item.label}</span>
            {item.href === "/dashboard/salarie/objectifs" && pendingUpdates > 0 ? (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F2CF6B] px-1.5 text-[11px] font-extrabold text-[#070B18]">
                {pendingUpdates}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      <button
        type="button"
        className="fixed left-4 top-4 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-[#262A36] bg-[#12141A] text-white lg:hidden"
        aria-label="Ouvrir le menu"
        onClick={() => setOpen(true)}
      >
        <Menu className="h-4 w-4" />
      </button>
      {open ? (
        <button
          type="button"
          aria-label="Fermer le menu"
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-screen w-[240px] flex-col border-r border-[#16181F] bg-[#07080B] py-4",
          open ? "flex" : "hidden lg:flex",
        )}
      >
        <div className="mb-4 flex items-center justify-between px-4">
          <Link href="/dashboard/salarie" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[11px] font-extrabold text-[#07080B]">
              BY
            </span>
            <span className="text-[15px] font-extrabold text-white">Byound</span>
          </Link>
          <button type="button" className="lg:hidden" aria-label="Fermer" onClick={() => setOpen(false)}>
            <X className="h-4 w-4 text-white" />
          </button>
        </div>
        {nav}
      </aside>
    </>
  );
}
