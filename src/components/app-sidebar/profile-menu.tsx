"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronUp } from "lucide-react";
import { SidebarTooltip } from "@/components/app-sidebar/sidebar-tooltip";
import type { NavProfileLink } from "@/lib/nav/types";
import { cn } from "@/lib/utils";

export function ProfileMenu({
  name,
  role,
  initials,
  avatarUrl,
  links,
  collapsed,
  onSignOut,
}: {
  name: string;
  role: string;
  initials: string;
  avatarUrl?: string | null;
  links: NavProfileLink[];
  collapsed: boolean;
  onSignOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const trigger = (
    <button
      type="button"
      aria-expanded={open}
      aria-haspopup="menu"
      onClick={() => setOpen((value) => !value)}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-[14px] border border-white/[0.08] bg-white/[0.045] p-2 text-left outline-none hover:bg-white/[0.06] focus-visible:ring-2 focus-visible:ring-[#6E5BFF]",
        collapsed && "justify-center p-1.5",
      )}
    >
      <span className="relative h-9 w-9 shrink-0">
        <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#6E5BFF] text-[11px] font-extrabold text-white">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            initials
          )}
        </span>
        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#151B3D] bg-[#3DDC97]" />
      </span>
      {!collapsed ? (
        <>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-extrabold text-white">{name}</span>
            <span className="block truncate text-[11px] text-[#C9CEEA]">{role}</span>
          </span>
          <ChevronUp className={cn("h-4 w-4 text-white/45 transition", open && "rotate-180")} />
        </>
      ) : null}
    </button>
  );

  return (
    <div ref={root} className="relative">
      {open ? (
        <div
          role="menu"
          className="absolute bottom-full left-0 right-0 z-30 mb-2 overflow-hidden rounded-2xl border border-white/10 bg-[#151B3D] py-1 shadow-2xl"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="block px-3 py-2 text-[13px] font-semibold text-[#C9CDDA] hover:bg-white/5 hover:text-white"
            >
              {link.label}
            </Link>
          ))}
          <button
            type="button"
            role="menuitem"
            onClick={onSignOut}
            className="block w-full px-3 py-2 text-left text-[13px] font-semibold text-[#FF6B7D] hover:bg-white/5"
          >
            Déconnexion
          </button>
        </div>
      ) : null}
      {collapsed ? <SidebarTooltip label={`${name} · ${role}`}>{trigger}</SidebarTooltip> : trigger}
    </div>
  );
}
