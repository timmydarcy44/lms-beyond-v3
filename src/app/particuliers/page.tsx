import type { Metadata } from "next";
import { headers } from "next/headers";

import { ParticuliersHubPage } from "@/components/edge-site/particuliers/particuliers-hub-page";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import { getEdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import {
  selectMisesEnAvant,
  selectParticuliersHeroFormations,
} from "@/lib/particuliers/particuliers-hero-formations";
import { PARTICULIERS_PAGE_DESCRIPTION, PARTICULIERS_PAGE_TITLE } from "@/lib/particuliers/particuliers-hub";
import { particuliersHubJsonLd } from "@/lib/particuliers/particuliers-jsonld";
import { prisma } from "@/lib/prisma";
import { generatePathMetadata, loadSeoPage, toNextMetadata } from "@/lib/seo/byound-seo";
import { SEO_OG_IMAGE_URL } from "@/lib/seo/published-copy";
import { getServerClient } from "@/lib/supabase/server";
import { fetchPublicTrainingCourses } from "@/lib/training-courses/queries";

const CANONICAL = `${BYOUND_PUBLIC_ORIGIN}/particuliers`;

export async function generateMetadata(): Promise<Metadata> {
  const base = await generatePathMetadata("/particuliers");
  const seo = await loadSeoPage("/particuliers");
  const merged = toNextMetadata({
    ...seo,
    title: PARTICULIERS_PAGE_TITLE,
    meta_description: PARTICULIERS_PAGE_DESCRIPTION,
    og_title: PARTICULIERS_PAGE_TITLE,
    og_description: PARTICULIERS_PAGE_DESCRIPTION,
    og_image_url: seo.og_image_url || SEO_OG_IMAGE_URL,
    canonical_url: CANONICAL,
  });
  return { ...base, ...merged };
}

async function verifiedBadgeCount(): Promise<number> {
  try {
    return await prisma.assertion.count({ where: { revoked: false } });
  } catch {
    return 0;
  }
}

export default async function ParticuliersPage() {
  const host = (await headers()).get("host");
  const routes = getEdgeMarketingRoutes(host);
  const supabase = await getServerClient();
  const courses = await fetchPublicTrainingCourses(supabase, "particulier");
  const formations = selectParticuliersHeroFormations(courses);
  const featured = selectMisesEnAvant(courses);
  const badgeCount = await verifiedBadgeCount();

  return (
    <EdgePremiumShell overlayNav showTopBar={false}>
      {particuliersHubJsonLd(routes, formations, courses).map((block, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(block) }}
        />
      ))}
      <ParticuliersHubPage
        routes={routes}
        formations={formations}
        courses={courses}
        featured={featured}
        verifiedBadgeCount={badgeCount}
      />
    </EdgePremiumShell>
  );
}
