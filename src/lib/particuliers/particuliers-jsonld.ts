import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import {
  catalogPriceEuros,
  inferParticulierFormat,
  isCpfEligible,
  nextSessionDate,
} from "@/lib/particuliers/catalog-format";
import { PARTICULIERS_FINANCE_FAQ, PARTICULIERS_PAGE_DESCRIPTION } from "@/lib/particuliers/particuliers-hub";
import type { ParticuliersHeroFormation } from "@/lib/particuliers/particuliers-hero-formations";
import type { TrainingCoursePublic } from "@/lib/training-courses/types";

const LOGO_URL = `${BYOUND_PUBLIC_ORIGIN}/icons/byound/byound-B-icone-carre-bleu-nuit-180.png`;

function courseJsonLd(course: TrainingCoursePublic, href: string) {
  const price = catalogPriceEuros(course);
  const format = inferParticulierFormat(course);
  const sessionDate = nextSessionDate(course);
  const instance =
    format === "intensif" && sessionDate
      ? {
          hasCourseInstance: {
            "@type": "CourseInstance",
            courseMode: /distance|en ligne|distanciel/i.test((course.formats ?? []).join(" "))
              ? "online"
              : "onsite",
            startDate: sessionDate,
            location: /distance|en ligne|distanciel/i.test((course.formats ?? []).join(" "))
              ? undefined
              : { "@type": "Place", name: "Caen", address: { "@type": "PostalAddress", addressLocality: "Caen" } },
          },
        }
      : {};

  return {
    "@type": "Course",
    name: course.title,
    description: course.short_description || course.accroche_courte || course.title,
    url: `${BYOUND_PUBLIC_ORIGIN}${href}`,
    provider: { "@type": "EducationalOrganization", name: "Byound", url: BYOUND_PUBLIC_ORIGIN },
    ...(price != null
      ? {
          offers: {
            "@type": "Offer",
            price: String(price),
            priceCurrency: "EUR",
          },
        }
      : {}),
    ...(isCpfEligible(course) && course.cpf_code
      ? {
          educationalCredentialAwarded: {
            "@type": "EducationalOccupationalCredential",
            credentialId: course.cpf_code,
          },
        }
      : {}),
    ...instance,
  };
}

export function particuliersHubJsonLd(
  routes: EdgeMarketingRoutes,
  hero: ParticuliersHeroFormation[],
  listed: TrainingCoursePublic[],
) {
  const pageUrl = `${BYOUND_PUBLIC_ORIGIN}${routes.particulier}`;
  const byId = new Map(listed.map((course) => [course.id, course]));

  const organization = {
    "@context": "https://schema.org",
    "@type": ["Organization", "EducationalOrganization"],
    name: "Byound",
    url: pageUrl,
    logo: LOGO_URL,
    description: PARTICULIERS_PAGE_DESCRIPTION,
  };

  const courses = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Formations Byound pour particuliers",
    numberOfItems: hero.length,
    itemListElement: hero.map((item, index) => {
      const course = byId.get(item.id);
      return {
        "@type": "ListItem",
        position: index + 1,
        item: course
          ? courseJsonLd(course, item.href)
          : {
              "@type": "Course",
              name: item.title,
              description: item.accroche,
              url: `${BYOUND_PUBLIC_ORIGIN}${item.href}`,
              provider: { "@type": "EducationalOrganization", name: "Byound", url: BYOUND_PUBLIC_ORIGIN },
            },
      };
    }),
  };

  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: PARTICULIERS_FINANCE_FAQ.map((item) => ({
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
      { "@type": "ListItem", position: 2, name: "Particuliers", item: pageUrl },
    ],
  };

  return [organization, courses, faq, breadcrumbs];
}
