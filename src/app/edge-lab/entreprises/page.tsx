import { EntreprisesPageContent } from "@/components/edge-site/entreprises-page-content";
import { SeoOnPageBlock } from "@/components/edge-site/seo/seo-on-page-block";

export async function generateMetadata() {
  const { loadSeoPage, toNextMetadata } = await import("@/lib/seo/byound-seo");
  return toNextMetadata(await loadSeoPage("/entreprises"));
}

export default async function EntreprisesPage() {
  return (
    <>
      <EntreprisesPageContent />
      <SeoOnPageBlock path="/entreprises" />
    </>
  );
}
