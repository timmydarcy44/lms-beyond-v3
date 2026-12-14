"use client";

import { useLayoutEffect, useRef, useState, type AnimationEvent, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { clearPageEnterPlay, focusPageHeading, takePageEnterTurn } from "@/lib/ui/page-enter";
import { cn } from "@/lib/utils";

function PageEnterFrame({ pathname, children }: { pathname: string; children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState(false);

  useLayoutEffect(() => {
    setPlay(takePageEnterTurn(pathname));
  }, [pathname]);

  useLayoutEffect(() => {
    if (!play) return;
    const root = rootRef.current;
    const target = root?.querySelector<HTMLElement>("[data-page-enter-content]") ?? root;
    focusPageHeading(target ?? null);
    const timer = window.setTimeout(() => clearPageEnterPlay(), 240);
    return () => window.clearTimeout(timer);
  }, [play, pathname]);

  const onAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.animationName === "page-enter") clearPageEnterPlay();
  };

  return (
    <div
      ref={rootRef}
      className={cn("page-enter-root min-h-0 w-full", play && "page-enter-active")}
      onAnimationEnd={onAnimationEnd}
    >
      {children}
    </div>
  );
}

export function PageEnter({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  return (
    <PageEnterFrame key={pathname} pathname={pathname}>
      {children}
    </PageEnterFrame>
  );
}
