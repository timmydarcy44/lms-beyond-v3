import { Inter } from "next/font/google";
import { headers } from "next/headers";
import { ByoundDemoRequestPage } from "@/components/edge-site/tarifs/byound-demo-request-page";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { getEdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import { generatePathMetadata } from "@/lib/seo/byound-seo";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

export function generateMetadata() {
  return generatePathMetadata("/business/demo");
}

export default async function Page() {
  const host = (await headers()).get("host");
  const routes = getEdgeMarketingRoutes(host);

  return (
    <EdgePremiumShell overlayNav={false} navChrome="light">
      <ByoundDemoRequestPage className={`${inter.className} min-h-screen bg-[#F7F8FC] text-[#0B1220]`} tarifsHref={routes.tarifs} />
    </EdgePremiumShell>
  );
}
