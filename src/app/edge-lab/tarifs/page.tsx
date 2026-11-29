import { Inter } from "next/font/google";
import { headers } from "next/headers";

import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { EdgePremiumTarifs } from "@/components/edge-site/premium/edge-premium-tarifs";
import { getEdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import { SeoOnPageBlock } from "@/components/edge-site/seo/seo-on-page-block";
import { generatePathMetadata } from "@/lib/seo/byound-seo";
import { cn } from "@/lib/utils";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

export function generateMetadata() {
  return generatePathMetadata("/tarifs");
}

export default async function TarifsPage() {
  const host = (await headers()).get("host");
  const routes = getEdgeMarketingRoutes(host);

  return (
    <EdgePremiumShell overlayNav={false} navChrome="light">
      <div className={cn(inter.className, "font-edge-sf antialiased")}>
        <EdgePremiumTarifs
          demoHref={routes.businessDemo}
          contactHref={routes.contact}
          signupHref={routes.entrepriseSignup}
        />
        <SeoOnPageBlock path="/tarifs" tone="light" />
      </div>
    </EdgePremiumShell>
  );
}
