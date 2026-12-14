"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { consumePageEnterSkip, focusPageHeading } from "@/lib/ui/page-enter";
import { cn } from "@/lib/utils";

/** Une fois le premier écran affiché, les navigations suivantes peuvent fondre. */
let primed = false;

function allowMotion() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (document.documentElement.getAttribute("data-neuro") === "on") return false;
  if (!primed) {
    consumePageEnterSkip();
    return false;
  }
  if (consumePageEnterSkip()) return false;
  return true;
}

function PageEnterInner({ children }: { children: ReactNode }) {
  const play = allowMotion();
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    primed = true;
    if (play) focusPageHeading(rootRef.current);
  }, [play]);

  return (
    <div ref={rootRef} className={cn("min-h-0 w-full", play && "page-enter")}>
      {children}
    </div>
  );
}

export function PageEnter({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  return <PageEnterInner key={pathname}>{children}</PageEnterInner>;
}
