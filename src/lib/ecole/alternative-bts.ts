import type { CfaSpecialization } from "@/lib/cfa-applications";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";

export const ALTERNATIVE_BTS_HUB_PATH = "/alternative-bts-alternance";

export const ALTERNATIVE_BTS_COLORS = {
  ntc: "#C9C2FF",
  mem: "#5EDCC3",
  rpms: "#F2CF6B",
  advantage: "#6BE39B",
  bg: "#070C1C",
  card: "#0E1430",
  border: "#1C2443",
} as const;

export type AlternativeBtsSlug = "ndrc" | "mco" | "gpme";

export type AlternativeCompareRow = {
  label: string;
  bts: string;
  titre: string;
  advantage?: "titre" | "bts";
};

export type AlternativeSkillBlock = {
  number: string;
  title: string;
  items: string[];
};

export type AlternativeBtsPage = {
  slug: AlternativeBtsSlug;
  path: string;
  btsShort: string;
  btsFull: string;
  titreShort: string;
  titreFull: string;
  color: string;
  duration: string | null;
  durationUnconfirmed?: boolean;
  candidaterHref: string;
  brochureSpecialization: CfaSpecialization | null;
  sourceDetail: string;
  cursusHref: string | null;
  companiesCursus: string | null;
  skills: AlternativeSkillBlock[];
  jobs: string[];
  enBref: string;
  compareRows: AlternativeCompareRow[];
  reasons: Array<{ title: string; body: string }>;
  whenBtsBetter: string;
  faq: Array<{ question: string; answer: string }>;
  title: string;
  metaDescription: string;
  h1Lead: string;
  h1Rest: string;
  ogTitle: string;
};

/** Compétences NTC alignées sur /ecole/ntc/ai-business (tronc commun, sans badges IA). */
export const NTC_SKILLS: AlternativeSkillBlock[] = [
  {
    number: "01",
    title: "Stratégie & marché",
    items: [
      "Veille commerciale",
      "Marché et concurrence",
      "Segmentation et ciblage",
      "Personas",
      "Opportunités commerciales",
      "Plan d’actions commerciales",
    ],
  },
  {
    number: "02",
    title: "Prospection & acquisition",
    items: [
      "Prospection multicanale",
      "Social selling",
      "Qualification des prospects",
      "Construction d’un portefeuille",
      "Inbound / outbound",
      "Suivi et actions correctives",
    ],
  },
  {
    number: "03",
    title: "Vente & négociation",
    items: [
      "Analyse du besoin",
      "Proposition technique et commerciale",
      "Argumentation",
      "Négociation B2B",
      "Objections et closing",
      "Communication commerciale",
    ],
  },
  {
    number: "04",
    title: "Expérience client",
    items: [
      "CRM et suivi client",
      "Fidélisation",
      "Expérience client",
      "Développement du portefeuille",
      "Pilotage de l’activité",
      "Reporting et KPI",
    ],
  },
];

/** Compétences MEM alignées sur /ecole/mem/retail-experience (tronc commun). */
export const MEM_SKILLS: AlternativeSkillBlock[] = [
  {
    number: "01",
    title: "Management d’équipe",
    items: [
      "Animation et cohésion d’équipe",
      "Plannings et coordination",
      "Entretiens et accompagnement",
      "Recrutement et intégration",
      "Prévention des risques",
    ],
  },
  {
    number: "02",
    title: "Dynamique commerciale",
    items: [
      "Approvisionnement et stocks",
      "Merchandising et mise en valeur de l’offre",
      "Accueil et expérience client",
      "Accessibilité et RSE",
      "Lutte contre le gaspillage",
    ],
  },
  {
    number: "03",
    title: "Performance & rentabilité",
    items: [
      "Tableaux de bord et indicateurs",
      "Analyse des ventes",
      "Marge et compte d’exploitation",
      "Démarque et pertes",
      "Suivi du plan d’actions",
    ],
  },
];

const NTC_JOBS = [
  "Commercial terrain",
  "Chargé d’affaires",
  "Technico-commercial",
  "Conseiller commercial",
  "Business developer junior",
  "Commercial sédentaire",
];

const MEM_JOBS = [
  "Manager de rayon",
  "Manager de surface de vente",
  "Chef de rayon",
  "Responsable de boutique",
  "Responsable de point de vente",
  "Responsable de magasin",
];

export const ALTERNATIVE_BTS_PAGES: Record<AlternativeBtsSlug, AlternativeBtsPage> = {
  ndrc: {
    slug: "ndrc",
    path: "/alternative-bts-ndrc",
    btsShort: "BTS NDRC",
    btsFull: "Négociation et digitalisation de la relation client",
    titreShort: "NTC",
    titreFull: "Négociateur technico-commercial",
    color: ALTERNATIVE_BTS_COLORS.ntc,
    duration: "1 an",
    candidaterHref: "/ecole/candidater?track=ntc",
    brochureSpecialization: "ai_business",
    sourceDetail: "alternative-bts-ndrc",
    cursusHref: "/ecole/ntc/ai-business",
    companiesCursus: null,
    skills: NTC_SKILLS,
    jobs: NTC_JOBS,
    enBref:
      "Byound School ne délivre pas le BTS NDRC. Nous préparons le titre professionnel Négociateur technico-commercial (NTC), de même niveau (Bac+2), en 1 an en alternance. Métiers visés : commercial terrain, chargé d’affaires, conseiller commercial.",
    compareRows: [
      { label: "Délivré par", bts: "Ministère de l’Éducation nationale", titre: "Ministère du Travail" },
      { label: "Niveau", bts: "5 · Bac+2", titre: "5 · Bac+2" },
      { label: "Durée", bts: "2 ans", titre: "1 an", advantage: "titre" },
      {
        label: "Contenu",
        bts: "Matières pro + culture générale, langue",
        titre: "100 % métier : prospection, négociation, suivi client",
        advantage: "titre",
      },
      {
        label: "Évaluation",
        bts: "Examen national",
        titre: "Mises en situation + dossier pro devant un jury",
        advantage: "titre",
      },
      { label: "Coût pour l’apprenti", bts: "Gratuit en apprentissage", titre: "Gratuit, plus salaire" },
      { label: "Après", bts: "Bac+3 possible", titre: "Bac+3 possible" },
    ],
    reasons: [
      {
        title: "Vous gagnez un an",
        body: "Le titre NTC se prépare en 12 mois, en alternance, au lieu de deux années de BTS.",
      },
      {
        title: "Le métier, pas des matières",
        body: "Chaque module correspond à une compétence attendue en entreprise.",
      },
      {
        title: "Une spécialité",
        body: "AI Business, Business Sport, Real Estate, Product Builder — le même titre NTC, un terrain différent.",
      },
      {
        title: "Évalué sur le terrain",
        body: "Des mises en situation, pas une copie.",
      },
    ],
    whenBtsBetter:
      "Si vous voulez garder des matières générales, avancer plus progressivement sur 2 ans, ou si l’école visée ensuite demande spécifiquement un BTS. Nos conseillers vous le diront franchement en entretien.",
    faq: [
      {
        question: "Le titre pro NTC est-il reconnu comme un BTS NDRC ?",
        answer:
          "Ce n’est pas la même certification, mais de même niveau (niveau 5, Bac+2). Les deux sont reconnus par l’État et inscrits au RNCP.",
      },
      {
        question: "Quelle est la différence entre NDRC et NTC ?",
        answer:
          "Le BTS NDRC est un diplôme de l’Éducation nationale en 2 ans. Le NTC est un titre professionnel du ministère du Travail, préparé en 1 an, 100 % métier, avec des mises en situation.",
      },
      {
        question: "Peut-on faire un Bac+3 après le NTC ?",
        answer:
          "Oui. Le NTC est de niveau 5 : une poursuite en Bac+3 (titre de niveau 6) est possible, comme après un BTS.",
      },
      {
        question: "Combien coûte le NTC en alternance ?",
        answer:
          "En apprentissage, la formation est prise en charge. Vous êtes rémunéré·e par l’entreprise. Byound School vous aide à trouver votre entreprise.",
      },
    ],
    title: "BTS NDRC Caen Le Havre | titre pro NTC",
    metaDescription:
      "BTS NDRC Caen et Le Havre : Byound prépare le titre pro NTC (Négociateur technico-commercial), même niveau Bac+2, en 1 an en alternance. Pas un BTS.",
    h1Lead: "Alternative au BTS NDRC à Caen et au Havre",
    h1Rest: "le titre pro NTC en 1 an",
    ogTitle: "Alternative au BTS NDRC : titre pro NTC à Caen et au Havre",
  },
  mco: {
    slug: "mco",
    path: "/alternative-bts-mco",
    btsShort: "BTS MCO",
    btsFull: "Management commercial opérationnel",
    titreShort: "MEM",
    titreFull: "Manager d’établissement marchand",
    color: ALTERNATIVE_BTS_COLORS.mem,
    duration: "1 an",
    candidaterHref: "/ecole/candidater?track=mem",
    brochureSpecialization: "retail_experience",
    sourceDetail: "alternative-bts-mco",
    cursusHref: "/ecole/mem/retail-experience",
    companiesCursus: null,
    skills: MEM_SKILLS,
    jobs: MEM_JOBS,
    enBref:
      "Byound School ne délivre pas le BTS MCO. Nous préparons le titre professionnel Manager d’établissement marchand (MEM), de même niveau (Bac+2), en 1 an en alternance. Métiers visés : responsable de magasin, manager de rayon, responsable de boutique.",
    compareRows: [
      { label: "Délivré par", bts: "Ministère de l’Éducation nationale", titre: "Ministère du Travail" },
      { label: "Niveau", bts: "5 · Bac+2", titre: "5 · Bac+2" },
      { label: "Durée", bts: "2 ans", titre: "1 an", advantage: "titre" },
      {
        label: "Contenu",
        bts: "Matières pro + générales",
        titre: "100 % métier : magasin, équipe, offre, client",
        advantage: "titre",
      },
      {
        label: "Évaluation",
        bts: "Examen national",
        titre: "Mises en situation + dossier pro devant un jury",
        advantage: "titre",
      },
      { label: "Coût pour l’apprenti", bts: "Gratuit en apprentissage", titre: "Gratuit, plus salaire" },
      { label: "Après", bts: "Bac+3 possible", titre: "Bac+3 possible" },
    ],
    reasons: [
      {
        title: "Vous gagnez un an",
        body: "Le titre MEM se prépare en 12 mois, en alternance, au lieu de deux années de BTS.",
      },
      {
        title: "Le métier, pas des matières",
        body: "Chaque module correspond à une compétence attendue en magasin.",
      },
      {
        title: "Une spécialité",
        body: "Retail Experience, Merchandising, Luxury & Premium, Sport Retail.",
      },
      {
        title: "Évalué sur le terrain",
        body: "Des mises en situation, pas une copie.",
      },
    ],
    whenBtsBetter:
      "Si vous voulez garder des matières générales, avancer plus progressivement sur 2 ans, ou si l’école visée ensuite demande spécifiquement un BTS MCO. Nos conseillers vous le diront franchement en entretien.",
    faq: [
      {
        question: "Le titre pro MEM est-il reconnu comme un BTS MCO ?",
        answer:
          "Ce n’est pas la même certification, mais de même niveau (niveau 5, Bac+2). Les deux sont reconnus par l’État et inscrits au RNCP.",
      },
      {
        question: "Quelle est la différence entre MCO et MEM ?",
        answer:
          "Le BTS MCO est un diplôme de l’Éducation nationale en 2 ans. Le MEM est un titre professionnel du ministère du Travail, préparé en 1 an, centré sur le magasin et l’équipe.",
      },
      {
        question: "Peut-on faire un Bac+3 après le MEM ?",
        answer:
          "Oui. Le MEM est de niveau 5 : une poursuite en Bac+3 (titre de niveau 6) est possible, comme après un BTS.",
      },
      {
        question: "Combien coûte le MEM en alternance ?",
        answer:
          "En apprentissage, la formation est prise en charge. Vous êtes rémunéré·e par l’entreprise. Byound School vous aide à trouver votre entreprise.",
      },
    ],
    title: "BTS MCO Caen Le Havre | titre pro MEM",
    metaDescription:
      "BTS MCO Caen et Le Havre : Byound prépare le titre pro MEM (Manager d’établissement marchand), même niveau Bac+2, en 1 an en alternance. Pas un BTS.",
    h1Lead: "Alternative au BTS MCO à Caen et au Havre",
    h1Rest: "le titre pro MEM en 1 an",
    ogTitle: "Alternative au BTS MCO : titre pro MEM à Caen et au Havre",
  },
  gpme: {
    slug: "gpme",
    path: "/alternative-bts-gpme",
    btsShort: "BTS GPME",
    btsFull: "Gestion de la PME",
    titreShort: "RPMS",
    titreFull: "Responsable de petite et moyenne structure",
    color: ALTERNATIVE_BTS_COLORS.rpms,
    duration: null,
    durationUnconfirmed: true,
    candidaterHref: "/ecole/candidater",
    brochureSpecialization: null,
    sourceDetail: "alternative-bts-gpme",
    cursusHref: null,
    companiesCursus: null,
    skills: [],
    jobs: [],
    enBref:
      "Byound School ne délivre pas le BTS GPME. Nous préparons le titre professionnel Responsable de petite et moyenne structure (RPMS), de même niveau (Bac+2), en alternance.",
    compareRows: [
      { label: "Délivré par", bts: "Ministère de l’Éducation nationale", titre: "Ministère du Travail" },
      { label: "Niveau", bts: "5 · Bac+2", titre: "5 · Bac+2" },
      { label: "Contenu", bts: "Matières pro + générales", titre: "100 % métier PME", advantage: "titre" },
      {
        label: "Évaluation",
        bts: "Examen national",
        titre: "Mises en situation + dossier pro devant un jury",
        advantage: "titre",
      },
      { label: "Après", bts: "Bac+3 possible", titre: "Bac+3 possible" },
    ],
    reasons: [
      {
        title: "Même niveau qu’un BTS",
        body: "Le RPMS est un titre professionnel de niveau 5 (Bac+2), reconnu par l’État.",
      },
      {
        title: "Le métier, pas des matières",
        body: "La formation vise la gestion et le pilotage d’une petite structure.",
      },
      {
        title: "En alternance",
        body: "Vous apprenez dans l’entreprise, avec un salaire, et Byound vous aide à trouver votre poste.",
      },
      {
        title: "Évalué en situation",
        body: "Dossier professionnel et mises en situation devant un jury, pas seulement un examen.",
      },
    ],
    whenBtsBetter:
      "Si vous voulez garder des matières générales, avancer plus progressivement sur 2 ans, ou si l’école visée ensuite demande spécifiquement un BTS GPME. Nos conseillers vous le diront franchement en entretien.",
    faq: [
      {
        question: "Le titre pro RPMS est-il reconnu comme un BTS GPME ?",
        answer:
          "Ce n’est pas la même certification, mais de même niveau (niveau 5, Bac+2). Les deux sont reconnus par l’État et inscrits au RNCP.",
      },
      {
        question: "Quelle est la différence entre GPME et RPMS ?",
        answer:
          "Le BTS GPME est un diplôme de l’Éducation nationale en 2 ans. Le RPMS est un titre professionnel du ministère du Travail, centré sur la responsabilité d’une petite ou moyenne structure.",
      },
      {
        question: "Peut-on faire un Bac+3 après le RPMS ?",
        answer:
          "Oui. Le RPMS est de niveau 5 : une poursuite en Bac+3 (titre de niveau 6) est possible, comme après un BTS.",
      },
      {
        question: "La formation est-elle payante ?",
        answer:
          "En apprentissage, la formation est prise en charge. Vous êtes rémunéré·e par l’entreprise.",
      },
    ],
    title: "BTS GPME Caen Le Havre | titre pro RPMS",
    metaDescription:
      "BTS GPME Caen et Le Havre : Byound prépare le titre pro RPMS (Responsable de petite et moyenne structure), même niveau Bac+2, en alternance. Pas un BTS.",
    h1Lead: "Alternative au BTS GPME à Caen et au Havre",
    h1Rest: "le titre pro RPMS",
    ogTitle: "Alternative au BTS GPME : titre pro RPMS à Caen et au Havre",
  },
};

export const ALTERNATIVE_BTS_LIST = Object.values(ALTERNATIVE_BTS_PAGES);

export const ALTERNATIVE_BTS_HUB = {
  path: ALTERNATIVE_BTS_HUB_PATH,
  sourceDetail: "alternative-bts-alternance",
  candidaterHref: "/ecole/candidater",
  brochureSpecialization: "ai_business" as CfaSpecialization,
  title: "BTS NDRC Caen Le Havre | NTC MEM RPMS",
  metaDescription:
    "BTS NDRC, MCO et GPME à Caen et au Havre : Byound School prépare les titres pro NTC, MEM et RPMS, même niveau Bac+2, en 1 an en alternance. Pas de BTS.",
  h1: "Une alternative au BTS, en 1 an et en alternance",
  chapo:
    "Byound School ne délivre pas de BTS. Nous préparons des titres professionnels du ministère du Travail, de même niveau (Bac+2), en 1 an au lieu de 2, avec une spécialité métier et une entreprise dès la rentrée.",
  faq: [
    {
      question: "Le titre professionnel a-t-il le même niveau qu’un BTS ?",
      answer:
        "Ce n’est pas le même diplôme, mais c’est le même niveau 5 (Bac+2). Les deux sont reconnus par l’État et inscrits au RNCP.",
    },
    {
      question: "Pourquoi 1 an au lieu de 2 ?",
      answer:
        "Le titre professionnel se concentre sur le métier. Les matières générales du BTS n’y figurent pas : la durée est plus courte, le rythme plus opérationnel.",
    },
    {
      question: "Peut-on poursuivre ses études après ?",
      answer: "Oui. Un titre de niveau 5 ouvre la poursuite vers un Bac+3 (niveau 6), comme après un BTS.",
    },
    {
      question: "La formation est-elle payante ?",
      answer:
        "En apprentissage, non : elle est prise en charge et vous êtes rémunéré·e. Byound School vous aide à trouver votre entreprise.",
    },
    {
      question: "Que se passe-t-il si je n’ai pas encore d’entreprise ?",
      answer:
        "Vous candidatez en 10 minutes. L’équipe vous accompagne ensuite dans la recherche d’entreprise, à Caen et au Havre.",
    },
  ],
  hubCompareRows: [
    { label: "Délivré par", bts: "Éducation nationale", titre: "Ministère du Travail" },
    { label: "Niveau", bts: "5 · Bac+2", titre: "5 · Bac+2" },
    { label: "Durée", bts: "2 ans", titre: "1 an" },
    { label: "Contenu", bts: "Matières pro + générales", titre: "100 % métier" },
    { label: "Évaluation", bts: "Examen national", titre: "Mises en situation devant un jury de pros" },
    { label: "Après", bts: "Bac+3 possible", titre: "Bac+3 possible" },
  ] as AlternativeCompareRow[],
};

export function alternativeBtsBySlug(slug: string): AlternativeBtsPage | null {
  if (slug === "ndrc" || slug === "mco" || slug === "gpme") return ALTERNATIVE_BTS_PAGES[slug];
  return null;
}

export function alternativeBtsInternalLinks(current: AlternativeBtsSlug) {
  const others = ALTERNATIVE_BTS_LIST.filter((page) => page.slug !== current);
  return [
    { href: ALTERNATIVE_BTS_HUB_PATH, label: "Toutes les alternatives au BTS" },
    ...others.map((page) => ({
      href: page.path,
      label: `Alternative au ${page.btsShort}`,
    })),
    ...(ALTERNATIVE_BTS_PAGES[current].cursusHref
      ? [{ href: ALTERNATIVE_BTS_PAGES[current].cursusHref!, label: `Voir le cursus ${ALTERNATIVE_BTS_PAGES[current].titreShort}` }]
      : []),
  ];
}

export function alternativeBtsJsonLd(page: AlternativeBtsPage) {
  const url = `${BYOUND_PUBLIC_ORIGIN}${page.path}`;
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: `${BYOUND_PUBLIC_ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: "École", item: `${BYOUND_PUBLIC_ORIGIN}/ecole` },
      {
        "@type": "ListItem",
        position: 3,
        name: "Alternatives au BTS",
        item: `${BYOUND_PUBLIC_ORIGIN}${ALTERNATIVE_BTS_HUB_PATH}`,
      },
      { "@type": "ListItem", position: 4, name: page.btsShort, item: url },
    ],
  };
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: page.faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
  const course = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: `Titre professionnel ${page.titreFull} (${page.titreShort})`,
    description: page.enBref,
    url,
    provider: {
      "@type": "EducationalOrganization",
      name: "Byound School",
      url: BYOUND_PUBLIC_ORIGIN,
    },
    educationalCredentialAwarded: `Titre professionnel ${page.titreFull} – niveau 5`,
    hasCourseInstance: [
      {
        "@type": "CourseInstance",
        courseMode: "blended",
        location: {
          "@type": "Place",
          name: "Caen",
          address: { "@type": "PostalAddress", addressLocality: "Caen", addressCountry: "FR" },
        },
      },
      {
        "@type": "CourseInstance",
        courseMode: "blended",
        location: {
          "@type": "Place",
          name: "Le Havre",
          address: { "@type": "PostalAddress", addressLocality: "Le Havre", addressCountry: "FR" },
        },
      },
    ],
  };
  return [breadcrumbs, faq, course];
}

export function alternativeBtsHubJsonLd() {
  const url = `${BYOUND_PUBLIC_ORIGIN}${ALTERNATIVE_BTS_HUB_PATH}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Accueil", item: `${BYOUND_PUBLIC_ORIGIN}/` },
        { "@type": "ListItem", position: 2, name: "École", item: `${BYOUND_PUBLIC_ORIGIN}/ecole` },
        { "@type": "ListItem", position: 3, name: "Alternatives au BTS", item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: ALTERNATIVE_BTS_HUB.faq.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    },
  ];
}
