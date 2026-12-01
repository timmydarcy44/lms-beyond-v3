import type { Metadata } from "next";
import { headers } from "next/headers";

import { BusinessHubPage } from "@/components/edge-site/business/business-hub-page";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { businessHubJsonLd } from "@/lib/business/business-jsonld";
import { selectBusinessHeroFormations } from "@/lib/business/business-hero-formations";
import { BUSINESS_PAGE_DESCRIPTION, BUSINESS_PAGE_TITLE } from "@/lib/business/business-hub";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import { getEdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import { generatePathMetadata, loadSeoPage, toNextMetadata } from "@/lib/seo/byound-seo";
import { SEO_OG_IMAGE_URL } from "@/lib/seo/published-copy";
import { getServerClient } from "@/lib/supabase/server";
import { fetchPublicTrainingCourses } from "@/lib/training-courses/queries";

const CANONICAL = `${BYOUND_PUBLIC_ORIGIN}/business`;

export async function generateMetadata(): Promise<Metadata> {
  const base = await generatePathMetadata("/business");
  const seo = await loadSeoPage("/business");
  const merged = toNextMetadata({
    ...seo,
    title: BUSINESS_PAGE_TITLE,
    meta_description: BUSINESS_PAGE_DESCRIPTION,
    og_title: BUSINESS_PAGE_TITLE,
    og_description: BUSINESS_PAGE_DESCRIPTION,
    og_image_url: seo.og_image_url || SEO_OG_IMAGE_URL,
    canonical_url: CANONICAL,
  });
  return { ...base, ...merged };
}

export default async function BusinessPage() {
  const host = (await headers()).get("host");
  const routes = getEdgeMarketingRoutes(host);
  const supabase = await getServerClient();
  const courses = await fetchPublicTrainingCourses(supabase, "entreprise");
  const formations = selectBusinessHeroFormations(courses);

  return (
    <EdgePremiumShell overlayNav showTopBar={false}>
      {businessHubJsonLd(routes, formations).map((block, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(block) }}
        />
      ))}
      <BusinessHubPage routes={routes} formations={formations} />
    </EdgePremiumShell>
  );
}
