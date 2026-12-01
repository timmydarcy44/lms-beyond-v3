import type { Metadata } from "next";
import { headers } from "next/headers";
import { permanentRedirect } from "next/navigation";

import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import { getEdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";

export const metadata: Metadata = {
  title: "Formation IA, vente et management en entreprise | Byound Business",
  alternates: { canonical: `${BYOUND_PUBLIC_ORIGIN}/business` },
  robots: { index: false, follow: true },
};

export default async function EntreprisesPage() {
  const host = (await headers()).get("host");
  permanentRedirect(getEdgeMarketingRoutes(host).business);
}
