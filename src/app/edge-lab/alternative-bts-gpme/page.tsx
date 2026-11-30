import { AlternativeBtsDetailPage } from "@/components/edge-site/ecole/alternative-bts-pages";
import { generatePathMetadata } from "@/lib/seo/byound-seo";

export function generateMetadata() {
  return generatePathMetadata("/alternative-bts-gpme");
}

export default function Page() {
  return <AlternativeBtsDetailPage slug="gpme" />;
}
