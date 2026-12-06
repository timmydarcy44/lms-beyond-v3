"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { lastSpaceCookie, sanitizeSpaceHref } from "@/lib/auth/welcome-space";

export function LastSpaceTracker() {
  const pathname = usePathname();

  useEffect(() => {
    const href = sanitizeSpaceHref(pathname);
    if (!href) return;
    try {
      document.cookie = lastSpaceCookie(href);
    } catch {
      /* ignore */
    }
  }, [pathname]);

  return null;
}
