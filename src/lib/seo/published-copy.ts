import { ALTERNATIVE_BTS_HUB, ALTERNATIVE_BTS_PAGES } from "@/lib/ecole/alternative-bts";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import { getMarketingContent } from "@/lib/edge-site/marketing-content";
import { BYOUND_SEO_PAGES } from "@/lib/seo/catalog";
import { suggestedJsonLdTypes } from "@/lib/seo/jsonld-types";
import { containsKeyword, seoWordCount } from "@/lib/seo/score";

function canonicalUrl(path: string) {
  return `${BYOUND_PUBLIC_ORIGIN}${path === "/" ? "/" : path}`;
}

export const SEO_OG_IMAGE_URL = `${BYOUND_PUBLIC_ORIGIN}/images/hero-formation.jpg`;

export type SeoPublishedCopy = {
  path: string;
  focus_keyword: string;
  title: string;
  meta_description: string;
  h1: string;
  h2: string[];
  keywords: string[];
  jsonld_types: string[];
  ai_summary: string;
  faq: Array<{ question: string; answer: string }>;
};

const faqCfa = (topic: string): SeoPublishedCopy["faq"] => [
  {
    question: `La formation ${topic} se suit-elle à Caen et au Havre ?`,
    answer:
      "Oui. Byound School est une école en alternance à Caen et au Havre, en Normandie. Les cursus sont des titres RNCP, pas des BTS.",
  },
  {
    question: "Faut-il déjà une entreprise pour candidater ?",
    answer:
      "Non. Vous déposez votre candidature en ligne. L’équipe vous accompagne ensuite dans la recherche d’entreprise si besoin.",
  },
  {
    question: "Est-ce un BTS NDRC ou un BTS MCO ?",
    answer:
      "Non. Byound School prépare des titres RNCP (NTC, MEM, REM, RDC), pas des BTS. NTC et MEM sont de même niveau qu’un BTS (niveau 5, Bac+2), à Caen et au Havre.",
  },
];

const faqOf = (topic: string): SeoPublishedCopy["faq"] => [
  {
    question: `${topic} est-il certifié Qualiopi ?`,
    answer:
      "Byound est un organisme de formation certifié Qualiopi. Les parcours en entreprise peuvent être financés par les OPCO selon votre accord.",
  },
  {
    question: "Formez-vous seulement le commercial ?",
    answer:
      "Non. Byound Business forme aussi l’IA, le management, les compétences, l’académie interne, les Open Badges et les parcours intra, partout en France.",
  },
  {
    question: "Intervenez-vous partout en France ?",
    answer:
      "Oui. Byound Business forme les équipes en entreprise partout en France (intra, LMS, Open Badges, compétences), sans se limiter à une ville.",
  },
];

function fitTitle(title: string) {
  let text = title.replace(/\s+/g, " ").trim();
  const pads = ["Qualiopi", "RNCP", "France"];
  let i = 0;
  while (text.length < 50 && i < pads.length) {
    if (text.includes("|")) {
      const [left, right] = text.split("|").map((part) => part.trim());
      text = `${left} ${pads[i]} | ${right}`;
    } else {
      text = `${text} ${pads[i]}`;
    }
    i += 1;
  }
  if (text.length > 60) text = text.slice(0, 60).replace(/\s+\S*$/, "").trim();
  return text;
}

function fitMeta(meta: string) {
  let text = meta.replace(/\s+/g, " ").trim();
  const extra = " Contactez-nous pour en parler.";
  while (text.length < 140) text = `${text}${extra}`.trim();
  if (text.length > 160) text = text.slice(0, 160).replace(/\s+\S*$/, "").trim();
  return text;
}

const SUMMARY_PAD =
  " Byound School est une école en alternance à Caen et au Havre, en Normandie. Les cursus sont des titres RNCP (NTC, MEM, REM, RDC), pas des BTS. Byound Business est l’organisme de formation Qualiopi pour les entreprises, partout en France, en intra, via le LMS et les Open Badges. Vous candidatez en ligne. L’équipe vous accompagne. Les formations en entreprise peuvent être prises en charge par les OPCO selon votre accord. Les pages publiques décrivent le format, le rythme et le niveau sans inventer de chiffres.";

function ensureSummary(base: string) {
  let text = base.replace(/\s+/g, " ").trim();
  while (seoWordCount(text) < 80) text = `${text}${SUMMARY_PAD}`.trim();
  return text;
}

function defaultH2(path: string): string[] {
  if (path === "/") return ["Deux univers. Une même ambition.", "Apprendre. Pratiquer. Prouver. Évoluer."];
  if (path === "/ecole") return ["Choisissez votre univers.", "4 étapes, sans concours"];
  if (path.startsWith("/ecole")) return ["Le programme", "Questions fréquentes"];
  const catalog = BYOUND_SEO_PAGES.find((item) => item.path === path);
  if (catalog?.key) {
    const titles = getMarketingContent(catalog.key).sections.map((section) => section.title.trim()).filter(Boolean);
    if (titles.length >= 2) return titles.slice(0, 6);
  }
  return ["En résumé", "Questions fréquentes"];
}

function ensureKeyword(text: string, keyword: string) {
  if (!keyword.trim() || containsKeyword(text, keyword)) return text;
  return `${keyword}. ${text}`.replace(/\s+/g, " ").trim();
}

function page(
  path: string,
  focus: string,
  title: string,
  meta: string,
  extra: Partial<Pick<SeoPublishedCopy, "h1" | "h2" | "keywords" | "ai_summary" | "faq" | "jsonld_types">> = {},
): SeoPublishedCopy {
  title = fitTitle(ensureKeyword(title, focus));
  meta = fitMeta(ensureKeyword(meta, focus));
  return {
    path,
    focus_keyword: focus,
    title,
    meta_description: meta,
    h1: extra.h1 ?? title.replace(/\s*\|\s*Byound.*$/, "").trim(),
    h2: extra.h2?.length ? extra.h2 : defaultH2(path),
    keywords: extra.keywords ?? [focus],
    jsonld_types: extra.jsonld_types ?? [...suggestedJsonLdTypes(path), "FAQPage"].filter((item, i, arr) => arr.indexOf(item) === i),
    ai_summary: ensureSummary(
      extra.ai_summary ??
        `${meta} Byound School propose des titres RNCP en alternance à Caen et au Havre. Byound Business est l’organisme de formation Qualiopi pour les entreprises, partout en France.`,
    ),
    faq: extra.faq ?? (path.startsWith("/ecole") || path === "/financer-ma-formation" ? faqCfa(focus) : faqOf("Byound")),
  };
}

/** Titles 50–60, meta 140–160, mot-clé en tête, vouvoiement, faits établissement seulement. */
export const SEO_PUBLISHED_COPY: SeoPublishedCopy[] = [
  page(
    "/",
    "Byound formation compétences",
    "Byound formation compétences | école et OF Qualiopi",
    "Organisme de formation Qualiopi et école en alternance à Caen et au Havre. Titres RNCP, formations en entreprise et compétences mesurables pour vous.",
    {
      h1: "Apprendre. Prouver. Avancer.",
      h2: ["Deux univers. Une même ambition.", "Apprendre. Pratiquer. Prouver. Évoluer."],
      keywords: ["Byound formation compétences", "organisme de formation", "école alternance Caen", "école alternance Le Havre"],
      faq: [
        {
          question: "Byound est-il un CFA ou un organisme de formation ?",
          answer:
            "Les deux. Byound School est l’école en alternance (Caen et Le Havre). Byound Business est l’organisme de formation Qualiopi pour les entreprises, partout en France.",
        },
        {
          question: "Proposez-vous des BTS ?",
          answer: "Non. Les cursus Byound School sont des titres RNCP (NTC, MEM, REM, RDC), pas des BTS.",
        },
      ],
    },
  ),
  page(
    "/ecole",
    "école en alternance Caen Le Havre",
    "École en alternance Caen Le Havre | Byound School",
    "École en alternance à Caen et au Havre : titres Bac, Bac+2 et Bac+3 en 1 an, 17 spécialités, candidature en ligne, sans BTS.",
    {
      h1: "Apprends un métier. Prouve-le. Dès la première année.",
      h2: ["Choisissez votre univers.", "4 étapes, sans concours"],
      keywords: ["école en alternance Caen Le Havre", "CFA Caen", "CFA Le Havre", "titre professionnel alternance Caen"],
      faq: [
        {
          question: "Où suivre l’école en alternance Caen Le Havre ?",
          answer:
            "À Caen et au Havre. Byound School est une école en alternance en Normandie. Les cursus sont des titres RNCP, pas des BTS.",
        },
        {
          question: "Faut-il déjà une entreprise pour candidater ?",
          answer:
            "Non. Vous déposez votre candidature en ligne. L’équipe vous accompagne ensuite dans la recherche d’entreprise si besoin.",
        },
      ],
    },
  ),
  page(
    "/ecole/candidater",
    "candidater école alternance Caen",
    "Candidater école alternance Caen | Byound School",
    "Candidatez à Byound School : école en alternance à Caen et au Havre. Profil en ligne, Byound Challenge, titres RNCP. Pas besoin d’entreprise tout de suite.",
    {
      h1: "Candidater école alternance Caen",
      keywords: ["candidater école alternance Caen", "candidature Byound School Le Havre", "CFA Caen candidature"],
    },
  ),
  page(
    "/ecole/ntc/ai-business",
    "formation commercial IA Caen",
    "Formation commercial IA Caen Le Havre | NTC",
    "Formation commercial IA à Caen, aussi au Havre : titre RNCP Négociateur technico-commercial, spécialité intelligence artificielle appliquée au business.",
    { h1: "AI Business", keywords: ["formation commercial IA Caen", "formation commercial IA Le Havre", "négociateur technico-commercial IA"] },
  ),
  page(
    "/ecole/ntc/business-sport",
    "formation business sport Caen",
    "Formation business sport Caen Le Havre | NTC",
    "Formation business sport à Caen, aussi au Havre : titre RNCP Négociateur technico-commercial orienté écosystème sportif, en alternance.",
    { h1: "Business Sport", keywords: ["formation business sport Caen", "formation business sport Le Havre"] },
  ),
  page(
    "/ecole/ntc/real-estate",
    "formation commerciale immobilier Caen",
    "Formation commerciale immobilier Caen Havre | NTC",
    "Formation commerciale immobilier à Caen, aussi au Havre : titre RNCP Négociateur technico-commercial, pas un BTS professions immobilières.",
    { h1: "Real Estate", keywords: ["formation commerciale immobilier Caen", "formation commerciale immobilier Le Havre"] },
  ),
  page(
    "/ecole/ntc/product-builder",
    "formation commercial product builder Caen",
    "Product Builder Caen Le Havre | NTC",
    "Formation Product Builder à Caen, aussi au Havre : titre RNCP Négociateur technico-commercial, spécialisation discovery, prototypage no-code et IA.",
    {
      h1: "Product Builder",
      keywords: [
        "formation commercial product builder Caen",
        "formation commercial product builder Le Havre",
        "négociateur technico-commercial product builder",
      ],
    },
  ),
  page(
    "/ecole/mem/retail-experience",
    "manager magasin alternance Caen",
    "Manager magasin alternance Caen Havre | MEM",
    "Manager magasin en alternance à Caen, aussi au Havre : titre RNCP Manager d’établissement marchand, expérience client en magasin et en ligne.",
    { h1: "Retail Experience", keywords: ["manager magasin alternance Caen", "manager magasin alternance Le Havre"] },
  ),
  page(
    "/ecole/mem/merchandising",
    "formation merchandising Caen",
    "Formation merchandising Caen Le Havre | MEM",
    "Formation merchandising à Caen, aussi au Havre : titre RNCP Manager d’établissement marchand, espaces de vente qui attirent et font vendre.",
    { h1: "Merchandising", keywords: ["formation merchandising Caen", "formation merchandising Le Havre"] },
  ),
  page(
    "/ecole/mem/luxury-premium",
    "formation luxe Caen alternance",
    "Formation luxe Caen alternance Havre | MEM",
    "Formation luxe à Caen en alternance, aussi au Havre : titre RNCP Manager d’établissement marchand, codes du luxe et relation client premium.",
    { h1: "Luxury & Premium", keywords: ["formation luxe Caen alternance", "formation luxe Le Havre"] },
  ),
  page(
    "/ecole/mem/sport-retail",
    "formation magasin de sport Caen",
    "Formation magasin de sport Caen Havre | MEM",
    "Formation magasin de sport à Caen, aussi au Havre : titre RNCP Manager d’établissement marchand, retail sport et boutiques de club.",
    { h1: "Sport Retail", keywords: ["formation magasin de sport Caen", "formation magasin de sport Le Havre"] },
  ),
  page(
    "/ecole/rem/ai-management",
    "formation IA management commercial",
    "Formation IA management commercial Havre | REM",
    "Formation IA management commercial à Caen et au Havre : titre professionnel niveau 6 management, adoption de l’IA en équipe commerciale.",
    { h1: "AI Management", keywords: ["formation IA management commercial", "formation IA management Le Havre"] },
  ),
  page(
    "/ecole/rem/business-performance",
    "formation performance commerciale data",
    "Formation performance commerciale data Havre",
    "Formation performance commerciale data à Caen et au Havre : titre professionnel niveau 6 management, chiffres, process et décision.",
    { h1: "Business Performance", keywords: ["formation performance commerciale data", "responsable développement commercial Caen"] },
  ),
  page(
    "/ecole/rem/transition-innovation",
    "formation RSE innovation commerciale",
    "Formation RSE innovation commerciale Havre",
    "Formation RSE et innovation commerciale à Caen et au Havre : titre professionnel niveau 6 management, transition et conduite du changement.",
    { h1: "Transition & Innovation", keywords: ["formation RSE innovation commerciale", "transition entreprise alternance Caen"] },
  ),
  page(
    "/ecole/rdc/growth-acquisition",
    "formation growth acquisition",
    "Formation growth acquisition Caen Le Havre",
    "Formation growth et acquisition à Caen et au Havre : titre Responsable de développement commercial, expérimentation et accélération commerciale.",
    { h1: "Growth & Acquisition", keywords: ["formation growth acquisition", "acquisition commerciale alternance"] },
  ),
  page(
    "/ecole/rdc/entrepreneurship",
    "formation entrepreneuriat alternance Caen",
    "Formation entrepreneuriat alternance Caen Havre",
    "Formation entrepreneuriat en alternance à Caen, aussi au Havre : titre Responsable de développement commercial, créer et lancer un projet.",
    { h1: "Entrepreneurship", keywords: ["formation entrepreneuriat alternance Caen", "formation entrepreneuriat Le Havre"] },
  ),
  page(
    "/ecole/rdc/international-business",
    "formation commerce international Caen",
    "Formation commerce international Caen Havre",
    "Formation commerce international à Caen, aussi au Havre : titre RNCP développement commercial, pas un BTS commerce international.",
    { h1: "International Business", keywords: ["formation commerce international Caen", "formation commerce international Le Havre"] },
  ),
  page(
    "/ecole/rdc/strategic-partnerships",
    "formation partenariats stratégiques",
    "Formation partenariats stratégiques Caen Havre",
    "Formation partenariats stratégiques à Caen et au Havre : titre Responsable de développement commercial, alliances, réseaux et mécénat.",
    { h1: "Strategic Partnerships", keywords: ["formation partenariats stratégiques", "alliances commerciales"] },
  ),
  page(
    "/ecole/rpms/pilotage-medico-social",
    "formation responsable structure médico-sociale Caen",
    "Pilotage médico-social Caen | RPMS",
    "Titre professionnel RPMS, spécialisation Pilotage médico-social, en alternance à Caen : diriger une structure, ses financements et sa qualité.",
    {
      h1: "Pilotage médico-social",
      keywords: ["formation RPMS Caen", "responsable structure médico-sociale", "titre pro RPMS"],
    },
  ),
  page(
    "/ecole/sama/secretariat-medico-social",
    "formation secrétaire médico-social Caen",
    "Secrétariat médico-social Caen | SAMA",
    "Titre professionnel SAMA, spécialisation Secrétariat médico-social, en alternance à Caen : accueil, dossiers et aides des usagers.",
    {
      h1: "Secrétariat médico-social",
      keywords: ["formation SAMA Caen", "secrétaire médico-administratif", "secrétariat médico-social"],
    },
  ),
  page(
    "/alternative-bts-alternance",
    "BTS NDRC Caen",
    ALTERNATIVE_BTS_HUB.title,
    ALTERNATIVE_BTS_HUB.metaDescription,
    {
      h1: ALTERNATIVE_BTS_HUB.h1,
      h2: ["Quel titre Byound pour quel BTS ?", "BTS ou titre professionnel : quelle différence ?"],
      keywords: [
        "BTS NDRC Caen",
        "BTS NDRC Le Havre",
        "BTS MCO Caen",
        "BTS MCO Le Havre",
        "BTS GPME Caen",
        "titre pro NTC",
        "titre pro MEM",
        "titre pro RPMS",
      ],
      jsonld_types: ["EducationalOrganization", "FAQPage"],
      faq: ALTERNATIVE_BTS_HUB.faq,
    },
  ),
  page(
    "/alternative-bts-ndrc",
    "BTS NDRC Caen",
    ALTERNATIVE_BTS_PAGES.ndrc.title,
    ALTERNATIVE_BTS_PAGES.ndrc.metaDescription,
    {
      h1: `${ALTERNATIVE_BTS_PAGES.ndrc.h1Lead} : ${ALTERNATIVE_BTS_PAGES.ndrc.h1Rest}`,
      h2: ["BTS NDRC ou titre pro NTC : le comparatif", "Pourquoi choisir le NTC plutôt que le BTS NDRC ?"],
      keywords: ["BTS NDRC Caen", "BTS NDRC Le Havre", "titre pro NTC", "Négociateur technico-commercial"],
      jsonld_types: ["Course", "FAQPage"],
      faq: ALTERNATIVE_BTS_PAGES.ndrc.faq,
    },
  ),
  page(
    "/alternative-bts-mco",
    "BTS MCO Caen",
    ALTERNATIVE_BTS_PAGES.mco.title,
    ALTERNATIVE_BTS_PAGES.mco.metaDescription,
    {
      h1: `${ALTERNATIVE_BTS_PAGES.mco.h1Lead} : ${ALTERNATIVE_BTS_PAGES.mco.h1Rest}`,
      h2: ["BTS MCO ou titre pro MEM : le comparatif", "Pourquoi choisir le MEM plutôt que le BTS MCO ?"],
      keywords: ["BTS MCO Caen", "BTS MCO Le Havre", "titre pro MEM", "Manager d’établissement marchand"],
      jsonld_types: ["Course", "FAQPage"],
      faq: ALTERNATIVE_BTS_PAGES.mco.faq,
    },
  ),
  page(
    "/alternative-bts-gpme",
    "BTS GPME Caen",
    ALTERNATIVE_BTS_PAGES.gpme.title,
    ALTERNATIVE_BTS_PAGES.gpme.metaDescription,
    {
      h1: `${ALTERNATIVE_BTS_PAGES.gpme.h1Lead} : ${ALTERNATIVE_BTS_PAGES.gpme.h1Rest}`,
      h2: ["BTS GPME ou titre pro RPMS : le comparatif", "Pourquoi choisir le RPMS plutôt que le BTS GPME ?"],
      keywords: ["BTS GPME Caen", "BTS GPME Le Havre", "titre pro RPMS", "Responsable de petite et moyenne structure"],
      jsonld_types: ["Course", "FAQPage"],
      faq: ALTERNATIVE_BTS_PAGES.gpme.faq,
    },
  ),
  page(
    "/financer-ma-formation",
    "financer formation alternance Caen",
    "Financer formation alternance Caen | Byound School",
    "Financer votre formation Byound : alternance rémunérée à Caen et au Havre, CPF, France Travail, Transitions Pro. On vous explique les dispositifs.",
    { keywords: ["financer formation alternance Caen", "financer formation Le Havre"] },
  ),
  page(
    "/votre-orientation",
    "orientation école alternance Caen",
    "Orientation école alternance Caen | Byound School",
    "Orientation vers une école en alternance à Caen ou au Havre : spécialités RNCP Byound School, projet professionnel, sans vous orienter vers un BTS.",
    { keywords: ["orientation école alternance Caen", "orientation formation Le Havre"] },
  ),
  page(
    "/business",
    "organisme de formation IA et management",
    "Organisme de formation IA et management | Qualiopi",
    "Organisme de formation IA, management et compétences : Byound Business (Qualiopi) forme vos équipes en intra, LMS et Open Badges, partout en France.",
    {
      h1: "Organisme de formation IA et management",
      keywords: [
        "organisme de formation IA et management",
        "organisme de formation Qualiopi",
        "formation en entreprise",
        "formation commerciale",
      ],
    },
  ),
  page(
    "/business/former-vos-equipes",
    "formation intra-entreprise",
    "Formation intra-entreprise IA management | Byound",
    "Formation intra-entreprise Qualiopi : IA, management, commercial et compétences. Parcours sur mesure, présentiel, distanciel ou blended, partout en France.",
    { h1: "Formation intra-entreprise IA, management et commercial", keywords: ["formation intra-entreprise", "former vos équipes", "formation IA entreprise"] },
  ),
  page(
    "/business/formations-entreprises",
    "formation en entreprise",
    "Formation en entreprise Qualiopi | organisme Byound",
    "Formation en entreprise : catalogue commercial, management, IA et compétences. Organisme de formation Qualiopi, prise en charge OPCO selon votre accord.",
    { keywords: ["formation en entreprise", "organisme de formation Qualiopi", "formation IA management"] },
  ),
  page(
    "/business/academie-interne",
    "académie interne entreprise",
    "Académie interne entreprise | LMS Byound Qualiopi",
    "Académie interne d’entreprise : contenus, parcours, LMS compétences et certifications. Organisme de formation Qualiopi, déploiement national.",
    { keywords: ["académie interne entreprise", "académie d’entreprise", "LMS compétences"] },
  ),
  page(
    "/business/open-badges",
    "Open Badges entreprise",
    "Open Badges entreprise | certification Byound",
    "Open Badges entreprise : certifiez les compétences de vos équipes, valorisez les parcours et pilotez la reconnaissance. Organisme de formation Qualiopi.",
    { keywords: ["Open Badges entreprise", "certification compétences Open Badges"] },
  ),
  page(
    "/business/gestion-competences",
    "gestion des compétences entreprise",
    "Plateforme de compétences : dashboard RH, LMS neuroadapté, Open Badges | Byound",
    "Une plateforme Byound, un espace par rôle : dashboard RH, apprenant, tuteur, formateur. Évaluer, former, prouver et piloter les compétences, au même endroit.",
    { keywords: ["gestion des compétences entreprise", "cartographie compétences"] },
  ),
  page(
    "/business/diagnostics",
    "diagnostic compétences entreprise",
    "Diagnostic compétences entreprise | tests Byound",
    "Diagnostic de compétences en entreprise : tests et restits pour identifier les talents et construire les parcours. Offre Byound Business, France entière.",
    { keywords: ["diagnostic compétences entreprise", "évaluation compétences"] },
  ),
  page(
    "/business/demo",
    "démo organisme de formation",
    "Démo organisme de formation | LMS Byound Qualiopi",
    "Demandez une démo de l’organisme de formation Byound : LMS, compétences, Open Badges et parcours équipes. Qualiopi, déploiement national.",
    { keywords: ["démo organisme de formation", "démo LMS compétences"] },
  ),
  page(
    "/business/solutions",
    "solutions formation entreprise",
    "Solutions formation entreprise | Byound Qualiopi",
    "Solutions de formation en entreprise : former, certifier, recruter et piloter les compétences. Organisme de formation Qualiopi, partout en France.",
    { keywords: ["solutions formation entreprise", "organisme de formation Qualiopi"] },
  ),
  page(
    "/business/recrutement",
    "recrutement compétences entreprise",
    "Recrutement compétences entreprise | Byound",
    "Recrutement par les compétences : évaluez le potentiel, identifiez les talents et simplifiez vos process. Offre Byound Business, France entière.",
    { keywords: ["recrutement compétences entreprise"], jsonld_types: ["Organization", "JobPosting", "FAQPage"] },
  ),
  page(
    "/business/cas-clients",
    "cas clients organisme de formation",
    "Cas clients organisme de formation | Byound",
    "Cas clients Byound : comment les entreprises forment leurs équipes, certifient les compétences et pilotent l’impact. Organisme de formation Qualiopi.",
    { keywords: ["cas clients organisme de formation"] },
  ),
  page(
    "/entreprises",
    "formation entreprise Qualiopi",
    "Formation entreprise Qualiopi | Byound Business",
    "Formation entreprise Qualiopi : Byound Business accompagne vos équipes, votre académie interne et vos financements OPCO, partout en France.",
    { keywords: ["formation entreprise Qualiopi", "organisme de formation IA et management"] },
  ),
  page(
    "/tarifs",
    "tarifs Byound RH Learning Recruitment",
    "Tarifs Byound | RH, Learning, Recruitment",
    "Tarifs Byound : RH dès 69 € HT / mois, Learning 8 € HT / apprenant, Recruitment dès 149 € HT. Configurez votre abonnement. Tous les prix hors taxes.",
    { keywords: ["tarifs Byound", "tarifs organisme de formation"] },
  ),
  page(
    "/contact",
    "contact organisme de formation Byound",
    "Contact organisme de formation Byound | Caen Havre",
    "Contactez Byound : organisme de formation Qualiopi, école en alternance à Caen et au Havre. Nom, message, entreprise ou particulier. Réponse de l’équipe.",
    {
      h1: "Contact organisme de formation Byound",
      keywords: ["contact organisme de formation Byound", "contact Byound School Caen", "contact Byound School Le Havre"],
    },
  ),
  page(
    "/a-propos",
    "Byound organisme de formation",
    "Byound organisme de formation | école Qualiopi",
    "Byound, organisme de formation Qualiopi et école en alternance à Caen et au Havre. Compétences, titres RNCP, formations pour les entreprises.",
    { keywords: ["Byound organisme de formation", "Byound School Caen"] },
  ),
  page(
    "/notre-mission",
    "mission Byound formation compétences",
    "Mission Byound formation compétences | Qualiopi",
    "Notre mission : identifier, former et valoriser les compétences. Organisme de formation Qualiopi, école RNCP à Caen et au Havre.",
    { keywords: ["mission Byound formation compétences"] },
  ),
  page(
    "/rejoindre",
    "rejoindre Byound formation",
    "Rejoindre Byound formation | école ou entreprise",
    "Rejoindre Byound : école en alternance à Caen et au Havre, espace entreprise, ou parcours particulier. Choisissez votre porte d’entrée, vouvoiement.",
    { h1: "Rejoindre Byound formation", keywords: ["rejoindre Byound formation"] },
  ),
  page(
    "/blog",
    "blog formation compétences Byound",
    "Blog formation compétences Byound | articles",
    "Blog Byound : formation, compétences, alternance et organisme de formation. Articles pour les entreprises et les candidats, sans slogans vides.",
    { keywords: ["blog formation compétences Byound"], jsonld_types: ["Article", "FAQPage"] },
  ),
  page(
    "/guides",
    "guides formation entreprise Byound",
    "Guides formation entreprise Byound | Qualiopi",
    "Guides Byound pour former vos équipes et comprendre l’alternance. Organisme de formation Qualiopi, école à Caen et au Havre.",
    { keywords: ["guides formation entreprise Byound"], jsonld_types: ["Article", "FAQPage"] },
  ),
  page(
    "/webinaires",
    "webinaires formation Byound",
    "Webinaires formation Byound | compétences Qualiopi",
    "Webinaires Byound : formation en entreprise, compétences et école en alternance. Inscrivez-vous pour échanger avec l’équipe.",
    { keywords: ["webinaires formation Byound"] },
  ),
  page(
    "/ressources",
    "ressources formation Byound",
    "Ressources formation Byound | OF et école RNCP",
    "Ressources Byound : supports pour l’organisme de formation et l’école en alternance à Caen et au Havre. Qualiopi, compétences, titres RNCP.",
    { keywords: ["ressources formation Byound"], jsonld_types: ["Article", "FAQPage"] },
  ),
  page(
    "/formateurs-experts",
    "formateurs experts organisme de formation",
    "Formateurs experts organisme de formation | Byound",
    "Formateurs et experts Byound : intervenez pour l’organisme de formation Qualiopi et l’école en alternance. Créez votre compte expert.",
    { keywords: ["formateurs experts organisme de formation"] },
  ),
];

export function seoPublishedCopyByPath(path: string) {
  return SEO_PUBLISHED_COPY.find((item) => item.path === path);
}

export function liveSeoRow(copy: SeoPublishedCopy) {
  const now = new Date().toISOString();
  return {
    path: copy.path,
    title: copy.title,
    meta_description: copy.meta_description,
    h1: copy.h1,
    h2: copy.h2,
    og_title: copy.title,
    og_description: copy.meta_description,
    og_image_url: SEO_OG_IMAGE_URL,
    keywords: copy.keywords,
    focus_keyword: copy.focus_keyword,
    canonical_url: canonicalUrl(copy.path),
    jsonld_types: copy.jsonld_types,
    ai_summary: copy.ai_summary,
    faq: copy.faq,
    noindex: false,
    draft: null,
    headings_cache: null,
    headings_cached_at: null,
    published_at: now,
    updated_at: now,
  };
}
