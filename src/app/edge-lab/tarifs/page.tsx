import { Inter } from "next/font/google";
import { headers } from "next/headers";

import { ByoundTarifsPage } from "@/components/edge-site/tarifs/byound-tarifs-page";
import { getEdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import { generatePathMetadata } from "@/lib/seo/byound-seo";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

export function generateMetadata() {
  return generatePathMetadata("/tarifs");
}

export default async function TarifsPage() {
  const host = (await headers()).get("host");
  const routes = getEdgeMarketingRoutes(host);

  return (
    <ByoundTarifsPage
      className={inter.className}
      demoHref={routes.businessDemo}
      catalogHref={routes.businessCatalogue}
    />
  );
}
