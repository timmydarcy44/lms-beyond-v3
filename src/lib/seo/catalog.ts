import type { MarketingPageKey } from "@/lib/edge-site/marketing-content";
import type { SeoPageGroup } from "@/lib/seo/overview";

export type SeoCatalogItem = {
  path: string;
  label: string;
  group: SeoPageGroup;
  key?: MarketingPageKey;
  title?: string;
  meta_description?: string;
};

/**
 * Pages publiques Byound réellement à optimiser.
 * Pas les landing génériques devenues hors produit (/online, /alternance, /admissions).
 */
export const BYOUND_SEO_PAGES: SeoCatalogItem[] = [
  { path: "/", label: "Accueil", group: "Marque" },
  {
    path: "/a-propos",
    label: "Qui sommes-nous",
    group: "Marque",
    key: "aPropos",
  },
  {
    path: "/notre-mission",
    label: "Notre mission",
    group: "Marque",
    key: "notreMission",
  },
  { path: "/contact", label: "Contact", group: "Marque", key: "contact" },
  { path: "/apprenants", label: "Apprenants", group: "Marque", key: "apprenants" },
  {
    path: "/formations",
    label: "Formations",
    group: "École",
    key: "formations",
  },
  {
    path: "/formations/bts",
    label: "Formations · BTS",
    group: "École",
    key: "formationsBts",
  },
  {
    path: "/formations/bachelor",
    label: "Formations · Bachelor",
    group: "École",
    key: "formationsBachelor",
  },
  {
    path: "/formations/mastere",
    label: "Formations · Mastère",
    group: "École",
    key: "formationsMastere",
  },
  { path: "/blog", label: "Blog", group: "Marque", key: "blog" },
  { path: "/guides", label: "Guides", group: "Marque", key: "guides" },
  { path: "/webinaires", label: "Webinaires", group: "Marque", key: "webinaires" },
  { path: "/ressources", label: "Ressources", group: "Marque", key: "ressources" },
  {
    path: "/formateurs-experts",
    label: "Formateurs / Experts",
    group: "Marque",
    key: "formateursExperts",
  },
  {
    path: "/rejoindre",
    label: "Rejoindre Byound",
    group: "Marque",
    title: "Rejoindre Byound",
    meta_description:
      "Choisissez votre porte d’entrée : école en alternance, compte entreprise, ou espace particulier.",
  },

  {
    path: "/ecole",
    label: "Byound School",
    group: "École",
    title: "Byound School — École en alternance",
    meta_description:
      "École en alternance à Caen et au Havre : titres Bac, Bac+2 et Bac+3, 17 spécialités, candidature en ligne.",
  },
  {
    path: "/ecole/candidater",
    label: "Candidater",
    group: "École",
    title: "Candidater — Byound School",
    meta_description:
      "Créez votre profil, passez le Byound Challenge et rejoignez la prochaine promotion Byound School à Caen ou au Havre.",
  },
  {
    path: "/ecole/ntc/product-builder",
    label: "NTC · Product Builder",
    group: "École",
    title: "Product Builder — Byound School",
    meta_description:
      "Préparez le titre professionnel Négociateur technico-commercial et apprenez à comprendre un besoin client, prototyper une solution et la faire grandir.",
  },
  {
    path: "/ecole/ntc/ai-business",
    label: "NTC · AI Business",
    group: "École",
    title: "AI Business — Byound School",
    meta_description:
      "Préparez le titre professionnel Négociateur technico-commercial et développez une spécialisation en intelligence artificielle appliquée au business.",
  },
  {
    path: "/ecole/ntc/business-sport",
    label: "NTC · Business Sport",
    group: "École",
    title: "Business Sport — Byound School",
    meta_description:
      "Préparez le titre professionnel Négociateur technico-commercial et développez le business de l’écosystème sportif.",
  },
  {
    path: "/ecole/ntc/real-estate",
    label: "NTC · Real Estate",
    group: "École",
    title: "Real Estate — Byound School",
    meta_description:
      "Préparez le titre professionnel Négociateur technico-commercial et développez le business de l’écosystème immobilier.",
  },
  {
    path: "/ecole/mem/retail-experience",
    label: "MEM · Retail Experience",
    group: "École",
    title: "Retail Experience — Byound School",
    meta_description:
      "Préparez le titre professionnel Manager d’établissement marchand et apprenez à concevoir des expériences client qui font revenir, en magasin comme en ligne.",
  },
  {
    path: "/ecole/mem/merchandising",
    label: "MEM · Merchandising",
    group: "École",
    title: "Merchandising — Byound School",
    meta_description:
      "Préparez le titre professionnel Manager d’établissement marchand et apprenez à concevoir des espaces de vente qui attirent, guident et font vendre.",
  },
  {
    path: "/ecole/mem/luxury-premium",
    label: "MEM · Luxury & Premium",
    group: "École",
    title: "Luxury & Premium — Byound School",
    meta_description:
      "Préparez le titre professionnel Manager d’établissement marchand et apprenez les codes des maisons de luxe et des enseignes premium.",
  },
  {
    path: "/ecole/mem/sport-retail",
    label: "MEM · Sport Retail",
    group: "École",
    title: "Sport Retail — Byound School",
    meta_description:
      "Préparez le titre professionnel Manager d’établissement marchand et apprenez à faire vivre un magasin de sport ou la boutique officielle d’un club.",
  },
  {
    path: "/ecole/rem/ai-management",
    label: "REM · AI Management",
    group: "École",
    title: "AI Management — Byound School",
    meta_description:
      "Préparez un titre professionnel de niveau 6 en management et apprenez à piloter l’arrivée de l’IA dans une entreprise.",
  },
  {
    path: "/ecole/rem/business-performance",
    label: "REM · Business Performance",
    group: "École",
    title: "Business Performance — Byound School",
    meta_description:
      "Préparez un titre professionnel de niveau 6 en management et apprenez à améliorer la performance d’une entreprise.",
  },
  {
    path: "/ecole/rem/transition-innovation",
    label: "REM · Transition & Innovation",
    group: "École",
    title: "Transition & Innovation — Byound School",
    meta_description:
      "Préparez un titre professionnel de niveau 6 en management et apprenez à transformer une entreprise : transition, innovation, équipes.",
  },
  {
    path: "/ecole/rdc/growth-acquisition",
    label: "RDC · Growth & Acquisition",
    group: "École",
    title: "Growth & Acquisition — Byound School",
    meta_description:
      "Préparez le titre Responsable de développement commercial et apprenez à faire grandir une entreprise : acquisition et IA.",
  },
  {
    path: "/ecole/rdc/entrepreneurship",
    label: "RDC · Entrepreneurship",
    group: "École",
    title: "Entrepreneurship — Byound School",
    meta_description:
      "Préparez le titre Responsable de développement commercial et apprenez à transformer une idée en entreprise.",
  },
  {
    path: "/ecole/rdc/international-business",
    label: "RDC · International Business",
    group: "École",
    title: "International Business — Byound School",
    meta_description:
      "Préparez le titre Responsable de développement commercial et apprenez à développer une entreprise au-delà des frontières.",
  },
  {
    path: "/ecole/rdc/strategic-partnerships",
    label: "RDC · Strategic Partnerships",
    group: "École",
    title: "Strategic Partnerships — Byound School",
    meta_description:
      "Préparez le titre Responsable de développement commercial et apprenez à faire grandir une entreprise grâce aux alliances.",
  },
  {
    path: "/ecole/rpms/pilotage-medico-social",
    label: "RPMS · Pilotage médico-social",
    group: "École",
    title: "Pilotage médico-social — Byound School",
    meta_description:
      "Titre professionnel RPMS, spécialisation Pilotage médico-social, en alternance à Caen. Diriger une structure : équipe, offre, financements et qualité.",
  },
  {
    path: "/ecole/sama/secretariat-medico-social",
    label: "SAMA · Secrétariat médico-social",
    group: "École",
    title: "Secrétariat médico-social — Byound School",
    meta_description:
      "Titre professionnel SAMA, spécialisation Secrétariat médico-social, en alternance à Caen. Accueil, dossiers et aides des usagers.",
  },
  {
    path: "/alternative-bts-alternance",
    label: "Alternatives au BTS",
    group: "École",
    title: "BTS NDRC Caen Le Havre | NTC MEM RPMS",
    meta_description:
      "BTS NDRC, MCO et GPME à Caen et au Havre : Byound School prépare les titres pro NTC, MEM et RPMS, même niveau Bac+2, en alternance. Pas de BTS.",
  },
  {
    path: "/alternative-bts-ndrc",
    label: "Alternative BTS NDRC · NTC",
    group: "École",
    title: "BTS NDRC Caen Le Havre | titre pro NTC",
    meta_description:
      "BTS NDRC Caen et Le Havre : Byound prépare le titre pro NTC, même niveau Bac+2, en 1 an en alternance. Pas un BTS.",
  },
  {
    path: "/alternative-bts-mco",
    label: "Alternative BTS MCO · MEM",
    group: "École",
    title: "BTS MCO Caen Le Havre | titre pro MEM",
    meta_description:
      "BTS MCO Caen et Le Havre : Byound prépare le titre pro MEM, même niveau Bac+2, en 1 an en alternance. Pas un BTS.",
  },
  {
    path: "/alternative-bts-gpme",
    label: "Alternative BTS GPME · RPMS",
    group: "École",
    title: "BTS GPME Caen Le Havre | titre pro RPMS",
    meta_description:
      "BTS GPME Caen et Le Havre : Byound prépare le titre pro RPMS, même niveau Bac+2, en alternance. Pas un BTS.",
  },
  {
    path: "/financer-ma-formation",
    label: "Financer ma formation",
    group: "École",
    title: "Financer ma formation | Byound",
    meta_description:
      "Alternance gratuite et rémunérée, CPF, France Travail, Transitions Pro : trouvez le financement de votre formation Byound.",
  },
  {
    path: "/votre-orientation",
    label: "Orientation",
    group: "École",
  },

  { path: "/business", label: "Business", group: "Business", key: "business" },
  {
    path: "/business/former-vos-equipes",
    label: "Former vos équipes",
    group: "Business",
    title: "Former vos équipes | Byound Business",
    meta_description:
      "Catalogue de formations professionnelles : 12 domaines, 80+ modules, parcours intra et inter, présentiel, distanciel et blended. Open Badges et niveaux 1 à 5.",
  },
  {
    path: "/business/formations-entreprises",
    label: "Formations entreprise",
    group: "Business",
    key: "businessFormations",
  },
  {
    path: "/business/academie-interne",
    label: "Académie interne",
    group: "Business",
    key: "businessAcademie",
  },
  {
    path: "/business/open-badges",
    label: "Open Badges",
    group: "Business",
  },
  {
    path: "/business/gestion-competences",
    label: "La plateforme",
    group: "Business",
    key: "businessCompetences",
  },
  {
    path: "/business/diagnostics",
    label: "Diagnostics",
    group: "Business",
  },
  {
    path: "/business/demo",
    label: "Démo",
    group: "Business",
    key: "businessDemo",
  },
  {
    path: "/business/solutions",
    label: "Solutions",
    group: "Business",
    key: "businessSolutions",
  },
  {
    path: "/business/recrutement",
    label: "Recrutement",
    group: "Business",
    key: "businessRecrutement",
  },
  {
    path: "/business/cas-clients",
    label: "Cas clients",
    group: "Business",
    key: "businessCasClients",
  },
  { path: "/entreprises", label: "Entreprises", group: "Business" },
  {
    path: "/particuliers",
    label: "Particuliers",
    group: "Marque",
    title: "Formations IA, no-code, vente et management pour particuliers | Byound",
    meta_description:
      "Modules de 2-3 h en ligne et formations intensives d’une semaine : IA, no-code, vente et management. Badges vérifiables.",
  },
  {
    path: "/online/formations",
    label: "Catalogue particuliers",
    group: "Marque",
    title: "Catalogue de formations pour particuliers | Byound",
    meta_description:
      "Formations courtes en ligne et intensives : IA, no-code, vente et management. Catalogue Byound pour particuliers.",
  },
  { path: "/tarifs", label: "Tarifs", group: "Business", key: "tarifs" },
];

export function byoundSeoCatalog(): SeoCatalogItem[] {
  return [...BYOUND_SEO_PAGES].sort((a, b) => a.path.localeCompare(b.path, "fr"));
}

export function seoCatalogItem(path: string) {
  return BYOUND_SEO_PAGES.find((item) => item.path === path);
}

export function isByoundSeoPath(path: string) {
  return BYOUND_SEO_PAGES.some((item) => item.path === path);
}
