import { Suspense } from "react";
import { Manrope } from "next/font/google";

import { CfaApplicationFlow } from "@/components/edge-site/cfa/cfa-application-flow";
import { SeoOnPageBlock } from "@/components/edge-site/seo/seo-on-page-block";
import { generatePathMetadata } from "@/lib/seo/byound-seo";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export function generateMetadata() {
  return generatePathMetadata("/ecole/candidater");
}

export default async function CfaApplyPage() {
  return (
    <div className={manrope.className}>
      <Suspense fallback={<div className="min-h-screen bg-[#070C1C]" />}>
        <CfaApplicationFlow />
      </Suspense>
      <SeoOnPageBlock path="/ecole/candidater" />
    </div>
  );
}
