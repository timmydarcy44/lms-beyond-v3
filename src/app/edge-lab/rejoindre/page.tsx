import { headers } from "next/headers";

import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { RejoindreChooserPage } from "@/components/edge-site/rejoindre-chooser-page";
import { SeoOnPageBlock } from "@/components/edge-site/seo/seo-on-page-block";
import { getEdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import { generatePathMetadata } from "@/lib/seo/byound-seo";

export function generateMetadata() {
  return generatePathMetadata("/rejoindre");
}

export default async function Page() {
  const host = (await headers()).get("host");
  const routes = getEdgeMarketingRoutes(host);

  return (
    <EdgePremiumShell overlayNav showTopBar={false}>
      <RejoindreChooserPage routes={routes} />
      <SeoOnPageBlock path="/rejoindre" />
    </EdgePremiumShell>
  );
}
