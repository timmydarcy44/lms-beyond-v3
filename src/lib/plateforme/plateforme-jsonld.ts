import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import {
  PLATEFORME_FAQ_JSONLD,
  PLATEFORME_PAGE_DESCRIPTION,
  PLATEFORME_PAGE_TITLE,
} from "@/lib/plateforme/plateforme-hub";

const LOGO_URL = `${BYOUND_PUBLIC_ORIGIN}/icons/byound/byound-B-icone-carre-bleu-nuit-180.png`;

export function plateformeHubJsonLd(routes: EdgeMarketingRoutes, ogImage: string) {
  const pageUrl = `${BYOUND_PUBLIC_ORIGIN}${routes.businessPlateformeCompetences}`;

  const software = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Byound — plateforme de compétences",
    applicationCategory: "BusinessApplication",
    additionalType: "https://schema.org/EducationalApplication",
    operatingSystem: "Web",
    url: pageUrl,
    image: ogImage,
    description: PLATEFORME_PAGE_DESCRIPTION,
    offers: {
      "@type": "Offer",
      url: `${BYOUND_PUBLIC_ORIGIN}${routes.tarifs}`,
      availability: "https://schema.org/OnlineOnly",
    },
    publisher: {
      "@type": "Organization",
      name: "Byound",
      url: BYOUND_PUBLIC_ORIGIN,
      logo: LOGO_URL,
    },
  };

  const webpage = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: PLATEFORME_PAGE_TITLE,
    description: PLATEFORME_PAGE_DESCRIPTION,
    url: pageUrl,
  };

  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: PLATEFORME_FAQ_JSONLD.map((item) => ({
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
      { "@type": "ListItem", position: 2, name: "La plateforme", item: pageUrl },
    ],
  };

  return [software, webpage, faq, breadcrumbs];
}
