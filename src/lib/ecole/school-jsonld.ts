import { BYOUND_SCHOOL_ADDRESS } from "@/lib/byound-school/program-facts";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import { SCHOOL_PARENTS_FAQ, SCHOOL_RNCP, SCHOOL_SPECIALTIES, SCHOOL_TITLE_FULL } from "@/lib/ecole/school-specialties";

const LOGO_URL = `${BYOUND_PUBLIC_ORIGIN}/icons/byound/byound-B-icone-carre-bleu-nuit-180.png`;

export function ecoleHubJsonLd(routes: EdgeMarketingRoutes) {
  const pageUrl = `${BYOUND_PUBLIC_ORIGIN}${routes.ecole}`;
  const educationalOrganization = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: "Byound School",
    url: pageUrl,
    logo: LOGO_URL,
    address: [
      {
        "@type": "PostalAddress",
        streetAddress: BYOUND_SCHOOL_ADDRESS.street,
        addressLocality: "Caen",
        postalCode: "14760",
        addressCountry: "FR",
      },
      {
        "@type": "PostalAddress",
        addressLocality: "Le Havre",
        addressCountry: "FR",
      },
    ],
  };

  const courses = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Spécialités Byound School",
    numberOfItems: SCHOOL_SPECIALTIES.length,
    itemListElement: SCHOOL_SPECIALTIES.map((item, index) => {
      const rncp = SCHOOL_RNCP[item.titleCode];
      return {
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Course",
          name: `${item.name} — ${item.levelLabel} ${item.titleCode}`,
          description: item.description,
          url: `${BYOUND_PUBLIC_ORIGIN}${routes[item.hrefKey]}`,
          provider: { "@type": "EducationalOrganization", name: "Byound School", url: BYOUND_PUBLIC_ORIGIN },
          educationalCredentialAwarded: SCHOOL_TITLE_FULL[item.titleCode],
          ...(rncp
            ? { occupationalCredentialAwarded: { "@type": "EducationalOccupationalCredential", credentialId: rncp.code, url: rncp.href } }
            : {}),
        },
      };
    }),
  };

  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: SCHOOL_PARENTS_FAQ.map((item) => ({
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
      { "@type": "ListItem", position: 2, name: "École", item: pageUrl },
    ],
  };

  return [educationalOrganization, courses, faq, breadcrumbs];
}
