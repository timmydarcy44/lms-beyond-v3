import { QUALIOPI_CERTIFICATE_MENTION } from "@/lib/ecole/school-specialties";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";

export const BUSINESS_PAGE_TITLE = "Formation IA, vente et management en entreprise | Byound Business";
export const BUSINESS_PAGE_DESCRIPTION =
  "Formations en IA, vente et management pour les entreprises. Diagnostic de départ, parcours sur mesure et compétences validées par des Open Badges. Organisme de formation certifié Qualiopi.";

export type BusinessNeedId = "comprendre" | "cartographier" | "former" | "marque";

export type BusinessNeed = {
  id: BusinessNeedId;
  label: string;
  question: string;
  color: string;
  textColor: string;
  kicker: string;
  title: string;
  body: string;
  chips: string[];
  hrefKey: keyof EdgeMarketingRoutes;
  moreLabel: string;
};

export const BUSINESS_NEEDS: BusinessNeed[] = [
  {
    id: "comprendre",
    label: "Comprendre vos collaborateurs",
    question: "Tests propriétaires Byound",
    color: "#6E5BFF",
    textColor: "#6E5BFF",
    kicker: "Diagnostic de départ",
    title: "Mesurer comment vos équipes fonctionnent, avant de former",
    body: "Nos tests propriétaires posent un point de départ : profil, compétences, écarts. Vous savez à qui s’adresser, et sur quoi.",
    chips: ["Tests propriétaires", "Point de départ", "Écarts"],
    hrefKey: "businessDiagnostics",
    moreLabel: "En savoir plus →",
  },
  {
    id: "cartographier",
    label: "Cartographier les compétences",
    question: "Les comparer à vos besoins métiers",
    color: "#1E8E4E",
    textColor: "#1E8E4E",
    kicker: "Cartographie",
    title: "Croiser ce que vos équipes savent faire avec ce dont le métier a besoin",
    body: "Une vue d’équipe : forces, manques, relais internes. Vous formez là où c’est utile, pas partout par principe.",
    chips: ["Équipe", "Besoins métiers", "Écarts"],
    hrefKey: "businessPlateformeCompetences",
    moreLabel: "En savoir plus →",
  },
  {
    id: "former",
    label: "Former et accompagner",
    question: "En optimisant le budget formation",
    color: "#2D7BE0",
    textColor: "#2D7BE0",
    kicker: "Parcours et financement",
    title: "Former au bon endroit, avec le bon format, le dossier OPCO avec vous",
    body: "Intra, inter ou à distance, à partir du diagnostic. Qualiopi, plan de développement des compétences : on monte le dossier avec vous.",
    chips: ["Sur mesure", "Qualiopi", "OPCO"],
    hrefKey: "businessFormerEquipes",
    moreLabel: "En savoir plus →",
  },
  {
    id: "marque",
    label: "Valoriser votre marque employeur",
    question: "Académie interne et preuves visibles",
    color: "#B8862F",
    textColor: "#B8862F",
    kicker: "Marque employeur",
    title: "Votre académie, votre nom, des compétences que l’on peut vérifier",
    body: "Vos parcours sous votre marque, des Open Badges que vos collaborateurs peuvent afficher. Une preuve concrète que vous développez les gens, pas seulement que vous les formez.",
    chips: ["Académie", "Open Badges", "Preuves"],
    hrefKey: "businessAcademie",
    moreLabel: "En savoir plus →",
  },
];

export const BUSINESS_TRUST = [
  {
    title: "Qualiopi",
    body: QUALIOPI_CERTIFICATE_MENTION ?? "Organisme de formation certifié Qualiopi.",
  },
  {
    title: "Finançable OPCO",
    body: "Au titre du plan de développement des compétences.",
  },
  {
    title: "Intra, inter, à distance",
    body: "Le format s’adapte à vos équipes et à vos contraintes.",
  },
  {
    title: "15 ans d’expérience",
    body: "En formation commerciale.",
  },
] as const;

export const BUSINESS_BADGE_STEPS = [
  {
    title: "On mesure le point de départ",
    body: "Un diagnostic avant de former, pour savoir où se situent vos équipes.",
  },
  {
    title: "Vos équipes pratiquent sur leurs vrais dossiers",
    body: "Les mises en situation portent sur le quotidien du métier, pas sur des cas inventés.",
  },
  {
    title: "Un expert du métier valide",
    body: "La compétence est confirmée par des critères publics, pas seulement par la présence.",
  },
  {
    title: "Vous suivez les progrès",
    body: "Les badges et le tableau de bord donnent une lecture partagée RH / managers.",
  },
] as const;

export const BUSINESS_STEPS = [
  {
    n: "01",
    title: "On échange sur vos besoins",
    body: "Un conseiller écoute le contexte, les équipes concernées et le résultat visé.",
  },
  {
    n: "02",
    title: "On diagnostique vos équipes",
    body: "Un point de départ mesuré, pour former là où c’est utile.",
  },
  {
    n: "03",
    title: "On forme, sur mesure",
    body: "Intra, inter ou à distance, à partir du catalogue et de vos dossiers.",
  },
  {
    n: "04",
    title: "On mesure et on certifie",
    body: "Progrès suivis, compétences validées par des Open Badges.",
  },
] as const;

export const BUSINESS_FINANCE_FAQ = [
  {
    question: "Les formations sont-elles finançables par l’OPCO ?",
    answer:
      "Oui, au titre du plan de développement des compétences, dans le cadre d’un organisme de formation certifié Qualiopi. Les conditions précises dépendent de votre OPCO et du dossier.",
  },
  {
    question: "Qui monte le dossier de financement ?",
    answer:
      "Nous préparons le dossier avec vous. Vous restez l’interlocuteur de votre OPCO ; nous fournissons les pièces pédagogiques et administratives nécessaires.",
  },
] as const;

export type BusinessTestimonial = {
  quote: string;
  name: string;
  role: string;
  company: string;
  temoignage_autorise: boolean;
  logo_autorise: boolean;
  logoUrl?: string | null;
};

/** Uniquement les témoignages et logos avec accord écrit. */
export function publishedBusinessTestimonials(): BusinessTestimonial[] {
  return [];
}

export function publishedBusinessLogos(): Array<{ name: string; src: string }> {
  return [];
}
