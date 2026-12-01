import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  applicationName: "Byound",
  manifest: "/manifest-edge.json",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/icons/byound/byound-B-icone-carre-bleu-nuit-192.png?v=4", type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Byound",
  },
  other: {
    "apple-mobile-web-app-title": "Byound",
  },
};

export default function ParticuliersLayout({ children }: { children: ReactNode }) {
  return children;
}
