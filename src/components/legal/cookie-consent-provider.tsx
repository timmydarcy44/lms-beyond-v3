"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { CookieConsentBanner } from "@/components/legal/cookie-consent-banner";
import type { CookieConsent } from "@/lib/legal/cookie-consent";

const CookieConsentContext = createContext<CookieConsent | null>(null);

export function useCookieConsent() {
  return useContext(CookieConsentContext);
}

export function CookieConsentProvider({ children }: { children: ReactNode }) {
  const [consent, setConsent] = useState<CookieConsent | null>(null);
  const onChange = useCallback((next: CookieConsent) => setConsent(next), []);
  const value = useMemo(() => consent, [consent]);

  return (
    <CookieConsentContext.Provider value={value}>
      {children}
      <CookieConsentBanner onChange={onChange} />
    </CookieConsentContext.Provider>
  );
}
