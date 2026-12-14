"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  consumePageEnterSkip,
  focusPageHeading,
  PAGE_ENTER_PATH_KEY,
} from "@/lib/ui/page-enter";

export function PageEnter({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const rootRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const target =
      root.querySelector<HTMLElement>("[data-page-enter-content]") ?? root;

    let last: string | null = null;
    try {
      last = sessionStorage.getItem(PAGE_ENTER_PATH_KEY);
      sessionStorage.setItem(PAGE_ENTER_PATH_KEY, pathname);
    } catch {
      last = pathname;
    }

    const skipWelcome = consumePageEnterSkip();
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const neuro = document.documentElement.getAttribute("data-neuro") === "on";
    const pageChanged = last !== null && last !== pathname && !skipWelcome;
    const shouldAnimate = pageChanged && !reduced && !neuro;

    target.classList.remove("page-enter");
    if (shouldAnimate) {
      void target.offsetWidth;
      target.classList.add("page-enter");
    }
    if (pageChanged) {
      focusPageHeading(target);
    }
  }, [pathname]);

  return (
    <div ref={rootRef} className="page-enter-root min-h-0 w-full">
      {children}
    </div>
  );
}
