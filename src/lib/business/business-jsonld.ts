import type { BusinessHeroFormation } from "@/lib/business/business-hero-formations";
import { BUSINESS_FINANCE_FAQ, BUSINESS_PAGE_DESCRIPTION } from "@/lib/business/business-hub";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";

const LOGO_URL = `${BYOUND_PUBLIC_ORIGIN}/icons/byound/byound-B-icone-carre-bleu-nuit-180.png`;

export function businessHubJsonLd(routes: EdgeMarketingRoutes, formations: BusinessHeroFormation[]) {
  const pageUrl = `${BYOUND_PUBLIC_ORIGIN}${routes.business}`;

  const organization = {
    "@context": "https://schema.org",
    "@type": ["Organization", "EducationalOrganization"],
    name: "Byound Business",
    legalName: "Byound",
    url: pageUrl,
    logo: LOGO_URL,
    description: BUSINESS_PAGE_DESCRIPTION,
  };

  const courses = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Formations Byound Business",
    numberOfItems: formations.length,
    itemListElement: formations.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Course",
        name: item.title,
        description: item.accroche,
        url: `${BYOUND_PUBLIC_ORIGIN}${item.href}`,
        provider: { "@type": "EducationalOrganization", name: "Byound Business", url: BYOUND_PUBLIC_ORIGIN },
      },
    })),
  };

  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: BUSINESS_FINANCE_FAQ.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: `${BYOUND_PUBLIC_ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: "Entreprises", item: pageUrl },
    ],
  };

  return [organization, courses, faq, breadcrumbs];
}
