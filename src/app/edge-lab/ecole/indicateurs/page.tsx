import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";

import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { getEdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";

export const metadata: Metadata = {
  title: "Indicateurs Byound School | Byound",
  description:
    "Indicateurs obligatoires de Byound School. Première promotion en cours : les taux seront publiés à l’issue.",
};

export default async function Page() {
  const host = (await headers()).get("host");
  const routes = getEdgeMarketingRoutes(host);

  return (
    <EdgePremiumShell overlayNav={false} navChrome="light" showTopBar={false}>
      <section className="bg-white px-5 py-28 text-[#0B0F1E] sm:px-8 lg:px-10">
        <div className="mx-auto max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5C6378]">Byound School</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight">Indicateurs</h1>
          <p className="mt-5 text-base leading-relaxed text-[#5C6378]">
            Les indicateurs de résultats seront publiés à l’issue de la première promotion. Aucun taux de
            réussite, d’insertion ou de rupture n’est affiché tant qu’il n’est pas calculé sur une promotion
            réelle.
          </p>
          <p className="mt-8">
            <Link href={routes.ecole} className="text-sm font-semibold text-[#6E5BFF]">
              ← Retour à l’école
            </Link>
          </p>
        </div>
      </section>
    </EdgePremiumShell>
  );
}
