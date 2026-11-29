import { Manrope } from "next/font/google";
import { headers } from "next/headers";
import { TestsPage } from "@/components/tests/tests-page";
import { HomeFooter } from "@/components/home/site-footer";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { getHomeContent } from "@/content/home";
import { getEdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import { SeoOnPageBlock } from "@/components/edge-site/seo/seo-on-page-block";
import { generatePathMetadata } from "@/lib/seo/byound-seo";

const manrope = Manrope({ subsets: ["latin"] });

export function generateMetadata() {
  return generatePathMetadata("/business/diagnostics");
}

export default async function Page() {
  const host = (await headers()).get("host");
  const routes = getEdgeMarketingRoutes(host);
  const content = getHomeContent(routes, host);

  return (
    <EdgePremiumShell overlayNav showTopBar={false} showFooter={false}>
      <div className={manrope.className}>
        <TestsPage demoHref={routes.contact} takeHref="/soft-skills/test" />
        <SeoOnPageBlock path="/business/diagnostics" tone="light" />
        <HomeFooter columns={content.footer} legal={content.legal} />
      </div>
    </EdgePremiumShell>
  );
}
