"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clapperboard, ListChecks, PenLine } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  {
    href: "/dashboard/entreprise/formations/demander",
    label: "Catalogue Byound",
    icon: Clapperboard,
  },
  {
    href: "/dashboard/entreprise/formations/demander-surmesure",
    label: "Créer et demander",
    icon: PenLine,
  },
  {
    href: "/dashboard/entreprise/formations/suivi",
    label: "Suivi des formations",
    icon: ListChecks,
  },
] as const;

export function AvecByoundTabs({ variant = "dark" }: { variant?: "dark" | "light" }) {
  const pathname = usePathname();
  const dark = variant === "dark";

  return (
    <nav
      className={cn(
        "mb-8 flex flex-wrap gap-2 border-b pb-3",
        dark ? "border-white/10" : "border-black/10",
      )}
      aria-label="Catalogue, création et suivi"
    >
      {TABS.map((tab) => {
        const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition",
              active
                ? dark
                  ? "bg-white text-black"
                  : "bg-[#0E1230] text-white"
                : dark
                  ? "bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
                  : "bg-black/[0.04] text-black/60 hover:bg-black/[0.08] hover:text-black",
            )}
          >
            <Icon className="h-4 w-4" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
