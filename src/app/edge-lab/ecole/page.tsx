import { headers } from "next/headers";
import type { Metadata } from "next";

import { EcoleHubPage } from "@/components/edge-site/ecole/ecole-hub-page";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { listByoundProgramFacts } from "@/lib/byound-school/program-facts-server";
import { ecoleHubJsonLd } from "@/lib/ecole/school-jsonld";
import { applySchoolCovers, parseSchoolUniverse } from "@/lib/ecole/school-specialties";
import { getEdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import { generatePathMetadata, loadSeoPage, toNextMetadata } from "@/lib/seo/byound-seo";
import { SEO_OG_IMAGE_URL } from "@/lib/seo/published-copy";

const ECOLE_TITLE = "École en alternance à Caen et au Havre · Bac+2 et Bac+3 | Byound School";
const ECOLE_DESCRIPTION =
  "Byound School à Caen et au Havre : titres Bac, Bac+2 et Bac+3 en 1 an, 16 spécialités, alternance rémunérée, candidature en ligne sans concours.";

export async function generateMetadata(): Promise<Metadata> {
  const base = await generatePathMetadata("/ecole");
  const seo = await loadSeoPage("/ecole");
  const merged = toNextMetadata({
    ...seo,
    title: ECOLE_TITLE,
    meta_description: ECOLE_DESCRIPTION,
    og_title: ECOLE_TITLE,
    og_description: ECOLE_DESCRIPTION,
    og_image_url: seo.og_image_url || SEO_OG_IMAGE_URL,
    canonical_url: seo.canonical_url,
  });
  return { ...base, ...merged };
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ univers?: string }>;
}) {
  const host = (await headers()).get("host");
  const routes = getEdgeMarketingRoutes(host);
  const programs = await listByoundProgramFacts();
  const specialties = applySchoolCovers(programs);
  const universeFilter = parseSchoolUniverse((await searchParams).univers);

  return (
    <EdgePremiumShell overlayNav showTopBar={false}>
      {ecoleHubJsonLd(routes).map((block, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(block) }}
        />
      ))}
      <EcoleHubPage routes={routes} specialties={specialties} universeFilter={universeFilter} />
    </EdgePremiumShell>
  );
}
