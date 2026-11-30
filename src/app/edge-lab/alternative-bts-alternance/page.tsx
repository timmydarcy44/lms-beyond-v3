import { AlternativeBtsHubPage } from "@/components/edge-site/ecole/alternative-bts-pages";
import { generatePathMetadata } from "@/lib/seo/byound-seo";

export function generateMetadata() {
  return generatePathMetadata("/alternative-bts-alternance");
}

export default function Page() {
  return <AlternativeBtsHubPage />;
}
