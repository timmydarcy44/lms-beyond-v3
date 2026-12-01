import type { Metadata } from "next";
import type { ReactNode } from "react";

const BYOUND_ICON = "/icons/byound/byound-B-icone-carre-bleu-nuit-180.png?v=3";

export const metadata: Metadata = {
  applicationName: "Byound",
  manifest: "/manifest-edge.json",
  icons: {
    icon: [{ url: BYOUND_ICON, type: "image/png", sizes: "180x180" }],
    apple: [{ url: BYOUND_ICON, sizes: "180x180", type: "image/png" }],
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
