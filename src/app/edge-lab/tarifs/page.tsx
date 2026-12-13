import { headers } from "next/headers";

import { ByoundTarifsPage } from "@/components/edge-site/tarifs/byound-tarifs-page";
import { getEdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import { generatePathMetadata } from "@/lib/seo/byound-seo";

export function generateMetadata() {
  return generatePathMetadata("/tarifs");
}

export default async function TarifsPage() {
  const host = (await headers()).get("host");
  const routes = getEdgeMarketingRoutes(host);

  return <ByoundTarifsPage demoHref={routes.businessDemo} catalogHref={routes.businessCatalogue} />;
}
