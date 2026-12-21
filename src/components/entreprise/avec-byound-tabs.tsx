"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const TABS = [
  {
    href: "/dashboard/entreprise/formations/demander",
    label: "Catalogue Byound",
    shortLabel: "Catalogue",
  },
  {
    href: "/dashboard/entreprise/formations/demander-surmesure",
    label: "Créer et demander",
    shortLabel: "Créer et demander",
  },
  {
    href: "/dashboard/entreprise/formations/suivi",
    label: "Suivi des formations",
    shortLabel: "Suivi",
  },
  {
    href: "/dashboard/entreprise/pilotage",
    label: "Pilotage",
    shortLabel: "Pilotage",
  },
] as const;

function isTabActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function allowIndicatorMotion() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (document.documentElement.getAttribute("data-neuro") === "on") return false;
  return true;
}

export function AvecByoundTabs({
  variant = "dark",
  compact = false,
  className,
}: {
  variant?: "dark" | "light";
  compact?: boolean;
  className?: string;
}) {
  const pathname = usePathname();
  const light = variant === "light";
  const trackRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });
  const [motion, setMotion] = useState(false);

  const activeIndex = TABS.findIndex((tab) => isTabActive(pathname, tab.href));

  useLayoutEffect(() => {
    setMotion(allowIndicatorMotion());
    const track = trackRef.current;
    const el = itemRefs.current[activeIndex];
    if (!track || !el) return;
    setIndicator({
      left: el.offsetLeft,
      width: el.offsetWidth,
      ready: true,
    });
  }, [pathname, activeIndex, light]);

  return (
    <nav
      className={cn(
        "max-w-full overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        !className && "mb-8",
        className,
      )}
      aria-label="Catalogue, création et suivi"
    >
      <div
        ref={trackRef}
        className={cn(
          "relative inline-flex min-w-max rounded-full p-[5px]",
          light ? "bg-[#E9EBF2]" : "bg-white/10",
        )}
      >
        {indicator.ready ? (
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute top-[5px] bottom-[5px] rounded-full",
              light
                ? "bg-white shadow-[0_2px_8px_rgba(11,18,32,.1)]"
                : "bg-white shadow-[0_2px_8px_rgba(0,0,0,.25)]",
              motion && "transition-[left,width] duration-200 ease-out",
            )}
            style={{ left: indicator.left, width: indicator.width }}
          />
        ) : null}
        {TABS.map((tab, index) => {
          const active = index === activeIndex;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              ref={(node) => {
                itemRefs.current[index] = node;
              }}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative z-[1] rounded-full px-4 py-[9px] text-[14px] font-bold outline-none",
                "focus-visible:ring-2 focus-visible:ring-[#6E4BFF] focus-visible:ring-offset-2",
                active
                  ? light
                    ? "text-[#0B1220]"
                    : "text-[#0B1220]"
                  : light
                    ? "text-[#5B6478] hover:text-[#0B1220]"
                    : "text-white/65 hover:text-white",
              )}
            >
              {compact ? tab.shortLabel : tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
