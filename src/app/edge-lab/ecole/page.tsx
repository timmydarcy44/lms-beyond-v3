import { headers } from "next/headers";

import { EcoleHubPage } from "@/components/edge-site/ecole/ecole-hub-page";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { getEdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import { generatePathMetadata } from "@/lib/seo/byound-seo";

export function generateMetadata() {
  return generatePathMetadata("/ecole");
}

export default async function Page() {
  const host = (await headers()).get("host");
  const routes = getEdgeMarketingRoutes(host);

  return (
    <EdgePremiumShell overlayNav showTopBar={false}>
      <EcoleHubPage routes={routes} />
    </EdgePremiumShell>
  );
}
