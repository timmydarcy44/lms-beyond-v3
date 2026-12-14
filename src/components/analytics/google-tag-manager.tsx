"use client";

import Script from "next/script";
import { useCookieConsent } from "@/components/legal/cookie-consent-provider";

export const GTM_ID = "GTM-5X5KFH5L";

export function GoogleTagManager() {
  const consent = useCookieConsent();
  if (!consent?.analytics && !consent?.marketing) return null;

  return (
    <>
      <Script id="gtm-init" strategy="afterInteractive">
        {`
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', {
  analytics_storage: '${consent.analytics ? "granted" : "denied"}',
  ad_storage: '${consent.marketing ? "granted" : "denied"}',
  ad_user_data: '${consent.marketing ? "granted" : "denied"}',
  ad_personalization: '${consent.marketing ? "granted" : "denied"}'
});
gtag('js', new Date());
        `.trim()}
      </Script>
      <Script
        id="gtm"
        src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`}
        strategy="afterInteractive"
      />
    </>
  );
}
