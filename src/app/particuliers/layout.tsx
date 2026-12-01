import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  applicationName: "Byound",
  manifest: "/manifest-edge.json",
  icons: {
    icon: [
      { url: "/favicon.ico?v=5", type: "image/x-icon" },
      { url: "/icon.svg?v=5", type: "image/svg+xml" },
      { url: "/favicon-32x32.png?v=5", type: "image/png", sizes: "32x32" },
    ],
    apple: [{ url: "/apple-touch-icon.png?v=5", sizes: "180x180", type: "image/png" }],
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
