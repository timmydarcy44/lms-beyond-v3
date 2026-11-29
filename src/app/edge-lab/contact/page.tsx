import { ByoundContactPage } from "@/components/edge-site/byound-contact-page";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { createMarketingPageMeta } from "@/components/edge-site/marketing/edge-marketing-route-page";
import { loadSeoPage, marketingPathForKey, webpageJsonLd } from "@/lib/seo/byound-seo";

export const generateMetadata = () => createMarketingPageMeta("contact");

export default async function Page() {
  const seo = await loadSeoPage(marketingPathForKey("contact"));
  return (
    <EdgePremiumShell overlayNav={false} navChrome="light">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webpageJsonLd(seo)) }} />
      <ByoundContactPage />
    </EdgePremiumShell>
  );
}
