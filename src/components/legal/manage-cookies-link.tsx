"use client";

import { openCookieSettings } from "@/lib/legal/cookie-consent";

export function ManageCookiesLink({ className }: { className?: string }) {
  return (
    <button type="button" className={className ?? "underline underline-offset-2 hover:text-white"} onClick={openCookieSettings}>
      Gérer les cookies
    </button>
  );
}
