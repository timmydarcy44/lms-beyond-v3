import type { Metadata } from "next";
import { headers } from "next/headers";

import { PlateformeHubPage } from "@/components/edge-site/plateforme/plateforme-hub-page";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import { getEdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import {
  PLATEFORME_PAGE_DESCRIPTION,
  PLATEFORME_PAGE_TITLE,
} from "@/lib/plateforme/plateforme-hub";
import { plateformeHubJsonLd } from "@/lib/plateforme/plateforme-jsonld";
import { generatePathMetadata, loadSeoPage, toNextMetadata } from "@/lib/seo/byound-seo";

const CANONICAL = `${BYOUND_PUBLIC_ORIGIN}/business/gestion-competences`;
const OG_IMAGE = `${CANONICAL}/opengraph-image`;

export async function generateMetadata(): Promise<Metadata> {
  const base = await generatePathMetadata("/business/gestion-competences");
  const seo = await loadSeoPage("/business/gestion-competences");
  const merged = toNextMetadata({
    ...seo,
    title: PLATEFORME_PAGE_TITLE,
    meta_description: PLATEFORME_PAGE_DESCRIPTION,
    og_title: PLATEFORME_PAGE_TITLE,
    og_description: PLATEFORME_PAGE_DESCRIPTION,
    og_image_url: OG_IMAGE,
    canonical_url: CANONICAL,
  });
  return { ...base, ...merged };
}

export default async function PlateformePage() {
  const host = (await headers()).get("host");
  const routes = getEdgeMarketingRoutes(host);

  return (
    <EdgePremiumShell overlayNav showTopBar={false}>
      {plateformeHubJsonLd(routes, OG_IMAGE).map((block, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(block) }}
        />
      ))}
      <PlateformeHubPage routes={routes} />
    </EdgePremiumShell>
  );
}
