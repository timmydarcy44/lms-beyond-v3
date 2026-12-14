export const COOKIE_CONSENT_NAME = "byound_cookie_consent";
export const COOKIE_CONSENT_VERSION = 1;
/** CNIL : conservation du choix 13 mois. */
export const COOKIE_CONSENT_MAX_AGE_SEC = 60 * 60 * 24 * 396;
export const OPEN_COOKIE_SETTINGS_EVENT = "byound:open-cookie-settings";

export type CookieConsent = {
  v: number;
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
};

export type CookieCategory = "necessary" | "analytics" | "marketing";

export function defaultDeniedConsent(): CookieConsent {
  return {
    v: COOKIE_CONSENT_VERSION,
    necessary: true,
    analytics: false,
    marketing: false,
    updatedAt: new Date().toISOString(),
  };
}

export function acceptAllConsent(): CookieConsent {
  return {
    v: COOKIE_CONSENT_VERSION,
    necessary: true,
    analytics: true,
    marketing: true,
    updatedAt: new Date().toISOString(),
  };
}

export function parseCookieConsent(raw: string | null | undefined): CookieConsent | null {
  if (!raw?.trim()) return null;
  try {
    const data = JSON.parse(raw) as Partial<CookieConsent>;
    if (data.v !== COOKIE_CONSENT_VERSION) return null;
    if (typeof data.analytics !== "boolean" || typeof data.marketing !== "boolean") return null;
    return {
      v: COOKIE_CONSENT_VERSION,
      necessary: true,
      analytics: data.analytics,
      marketing: data.marketing,
      updatedAt: typeof data.updatedAt === "string" ? data.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function readBrowserConsent(): CookieConsent | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_CONSENT_NAME}=`));
  if (!match) return null;
  try {
    return parseCookieConsent(decodeURIComponent(match.slice(COOKIE_CONSENT_NAME.length + 1)));
  } catch {
    return null;
  }
}

export function cookieConsentSetString(consent: CookieConsent): string {
  const value = encodeURIComponent(JSON.stringify(consent));
  const secure = typeof location !== "undefined" && location.protocol === "https:" ? "; Secure" : "";
  return `${COOKIE_CONSENT_NAME}=${value}; Path=/; Max-Age=${COOKIE_CONSENT_MAX_AGE_SEC}; SameSite=Lax${secure}`;
}

export function persistBrowserConsent(consent: CookieConsent) {
  document.cookie = cookieConsentSetString(consent);
  if (!consent.marketing) {
    document.cookie = "byound_school_utm=; Path=/; Max-Age=0; SameSite=Lax";
  }
  if (!consent.analytics) {
    document.cookie
      .split(";")
      .map((part) => part.trim().split("=")[0])
      .filter((key) => key === "_gid" || key === "_gat" || key === "_gcl_au" || key.startsWith("_ga"))
      .forEach((key) => {
        document.cookie = `${key}=; Path=/; Max-Age=0; SameSite=Lax`;
      });
  }
}

export function openCookieSettings() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT));
}
