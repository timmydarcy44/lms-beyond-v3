import { EdgeBusinessFormerEquipesPage } from "@/components/edge-site/business/edge-business-former-equipes-page";
import { EdgePremiumBrandPillars } from "@/components/edge-site/premium/edge-premium-brand-pillars";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { fetchPublicTrainingCourses } from "@/lib/training-courses/queries";
import { getServerClient } from "@/lib/supabase/server";
import { SeoOnPageBlock } from "@/components/edge-site/seo/seo-on-page-block";
import { generatePathMetadata } from "@/lib/seo/byound-seo";

export function generateMetadata() {
  return generatePathMetadata("/business/former-vos-equipes");
}

export default async function Page() {
  const supabase = await getServerClient();
  const courses = await fetchPublicTrainingCourses(supabase, "entreprise");

  return (
    <EdgePremiumShell overlayNav={false}>
      <EdgeBusinessFormerEquipesPage initialCourses={courses} />
      <EdgePremiumBrandPillars />
      <SeoOnPageBlock path="/business/former-vos-equipes" tone="light" />
    </EdgePremiumShell>
  );
}
