import type { Metadata } from "next";
import { headers } from "next/headers";
import { Fraunces, Inter } from "next/font/google";
import { JessicaContentinHeader } from "@/components/jessica-contentin/header";
import { JessicaContentinFooter } from "@/components/jessica-contentin/footer";
import { FloatingCartBadge } from "@/components/jessica-contentin/floating-cart-badge";
import { generateSEOMetadata } from "@/lib/seo/jessica-contentin-seo";

function isJessicaRefontePath(pathname: string) {
  const path = pathname.replace(/\/$/, "") || "/";
  return (
    path === "/" ||
    path === "/jessica-contentin" ||
    path === "/consultations" ||
    path === "/jessica-contentin/consultations" ||
    path === "/methode" ||
    path === "/jessica-contentin/methode" ||
    path === "/cabinet" ||
    path === "/jessica-contentin/cabinet"
  );
}

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// Métadonnées par défaut (seront surchargées par chaque page)
export const metadata: Metadata = {
  ...generateSEOMetadata("home"),
  metadataBase: new URL("https://jessicacontentin.fr"),
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export async function JessicaContentinLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = (await headers()).get("x-url-pathname") ?? "";
  if (isJessicaRefontePath(pathname)) {
    return <>{children}</>;
  }
  return (
    <div className={`jessica-contentin-site min-h-screen bg-[#F8F5F0] ${fraunces.variable} ${inter.variable}`}>
      <JessicaContentinHeader/>
      <main className="pt-0">{children}</main>
      <JessicaContentinFooter />
      <FloatingCartBadge />
    </div>
  );
}

export default JessicaContentinLayout;

