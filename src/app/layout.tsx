import './globals.css';
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { GoogleTagManager } from "@/components/analytics/google-tag-manager";
import PageViewTracker from "@/components/analytics/page-view-tracker";
import { CookieConsentProvider } from "@/components/legal/cookie-consent-provider";
import { NeuroDocumentFlag } from "@/components/ui/neuro-document-flag";
import { UtmCapture } from "@/components/edge-site/utm-capture";
import { PomodoroProvider } from "@/components/apprenant/pomodoro-provider";
import { AuthHashRedirect } from "@/components/auth/auth-hash-redirect";
import { SupabaseProvider } from "@/components/providers/supabase-provider";
import { Toaster } from "sonner";
import { AppleActionConfirmHost } from "@/components/lms/apple-action-confirm-host";
import { headers } from "next/headers";
import { BYOUND_PUBLIC_ORIGIN, bareHostname } from "@/lib/edge-site/byound-host";
import { getServerClient } from "@/lib/supabase/server";

const ICON_V = "v=5";
const BYOUND_ICONS: NonNullable<Metadata["icons"]> = {
  icon: [
    { url: `/favicon.ico?${ICON_V}`, type: "image/x-icon" },
    { url: `/icon.svg?${ICON_V}`, type: "image/svg+xml" },
    { url: `/favicon-32x32.png?${ICON_V}`, type: "image/png", sizes: "32x32" },
    { url: `/favicon-16x16.png?${ICON_V}`, type: "image/png", sizes: "16x16" },
    { url: `/icons/byound/byound-B-icone-carre-bleu-nuit-192.png?${ICON_V}`, type: "image/png", sizes: "192x192" },
  ],
  apple: [{ url: `/apple-touch-icon.png?${ICON_V}`, sizes: "180x180", type: "image/png" }],
};

export async function generateMetadata(): Promise<Metadata> {
  const h = await headers();
  const host = bareHostname(h.get("host"));

  if (host === "edgebs.fr" || host === "byound.fr") {
    return {
      metadataBase: new URL(BYOUND_PUBLIC_ORIGIN),
      title: {
        default: "Byound",
        template: "%s · Byound",
      },
      applicationName: "Byound",
      manifest: "/manifest-edge.json",
      icons: BYOUND_ICONS,
      appleWebApp: {
        capable: true,
        statusBarStyle: "black-translucent",
        title: "Byound",
      },
      other: {
        "apple-mobile-web-app-title": "Byound",
        "mobile-web-app-capable": "yes",
      },
    };
  }

  return {
    manifest: host.includes("jessica") ? "/manifest.json" : "/manifest-edge.json",
    icons: BYOUND_ICONS,
    appleWebApp: {
      capable: true,
      statusBarStyle: "black-translucent",
      title: "Byound",
    },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const h = await headers();
  const host = bareHostname(h.get("host"));
  if (host === "edgebs.fr" || host === "byound.fr") {
    return { themeColor: "#0a0a0a" };
  }
  return { themeColor: "#0d1b2e" };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const h = await headers();
  const orgSlug = (h.get("x-org-slug") ?? "").trim() || null;

  let orgLogoUrl: string | null = null;
  let primaryColor: string | null = null;
  if (orgSlug) {
    const supabase = await getServerClient();
    if (supabase) {
      const { data: org } = await supabase
        .from("organizations")
        .select("logo_url, logo, primary_color")
        .eq("slug", orgSlug)
        .maybeSingle();
      orgLogoUrl = String((org as any)?.logo_url ?? (org as any)?.logo ?? "").trim() || null;
      primaryColor = String((org as any)?.primary_color ?? "").trim() || null;
    }
  }

  return (
    <html lang="fr">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("beyond_neuro_mode")==="on"||localStorage.getItem("dyslexiaMode")==="true")document.documentElement.setAttribute("data-neuro","on")}catch(e){}`,
          }}
        />
        <link rel="icon" href={`/favicon.ico?${ICON_V}`} />
        <link rel="icon" href={`/icon.svg?${ICON_V}`} type="image/svg+xml" />
        <link rel="icon" href={`/favicon-32x32.png?${ICON_V}`} type="image/png" sizes="32x32" />
        <link rel="apple-touch-icon" href={`/apple-touch-icon.png?${ICON_V}`} />
      </head>
      <body
        data-org-slug={orgSlug ?? undefined}
        data-org-logo-url={orgLogoUrl ?? undefined}
        style={
          (primaryColor
            ? ({ ["--primary" as any]: primaryColor } as React.CSSProperties)
            : undefined)
        }
      >
        <CookieConsentProvider>
          <NeuroDocumentFlag />
          <GoogleTagManager />
          <SupabaseProvider>
            <AuthHashRedirect />
            <PomodoroProvider>
              <Suspense fallback={null}>
                <PageViewTracker />
              </Suspense>
              <UtmCapture />
              {children}
            </PomodoroProvider>
            <Toaster richColors position="top-center" />
            <AppleActionConfirmHost />
          </SupabaseProvider>
        </CookieConsentProvider>
      </body>
    </html>
  );
}
