import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import { getEdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";

/** Page OPCO retirée du front public (audit Qualiopi) — financement entreprise uniquement. */
export const metadata: Metadata = {
  title: "Financement — Byound Business",
  description: "Financement par l'entreprise cliente. Contactez Byound pour un devis.",
  alternates: { canonical: `${BYOUND_PUBLIC_ORIGIN}/business` },
  robots: { index: false, follow: false },
};

export default async function Page() {
  const host = (await headers()).get("host");
  redirect(getEdgeMarketingRoutes(host).business);
}
