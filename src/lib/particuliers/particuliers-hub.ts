import { QUALIOPI_CERTIFICATE_MENTION } from "@/lib/ecole/school-specialties";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import type { TrainingCoursePublic } from "@/lib/training-courses/types";
import { courseDetailHref } from "@/lib/particuliers/catalog-format";

export const PARTICULIERS_PAGE_TITLE =
  "Formations IA, no-code, vente et management pour particuliers | Byound";

export const PARTICULIERS_PAGE_DESCRIPTION =
  "Modules de 2-3 h en ligne et formations intensives d’une semaine : IA, no-code, vente et management. Badges vérifiables. Organisme de formation certifié Qualiopi.";

export const PARTICULIERS_TRUST = [
  {
    title: "Qualiopi",
    body: QUALIOPI_CERTIFICATE_MENTION ?? "Organisme de formation certifié Qualiopi.",
  },
  {
    title: "Financements possibles",
    body: "Selon la formation et votre situation — jamais une promesse générale.",
  },
  {
    title: "En ligne ou à Caen",
    body: "Modules à votre rythme, ou intensif en petit groupe.",
  },
  {
    title: "Badge vérifiable",
    body: "Une preuve publique de ce que vous savez faire.",
  },
] as const;

export const PARTICULIERS_BADGE_STEPS = [
  {
    title: "Vous choisissez une compétence",
    body: "Un module court ou une semaine intensive, selon l’écart à combler.",
  },
  {
    title: "Vous pratiquez",
    body: "En ligne à votre rythme, ou sur un projet réel en petit groupe.",
  },
  {
    title: "Un expert valide",
    body: "La compétence est confirmée selon des critères publics.",
  },
  {
    title: "Vous affichez la preuve",
    body: "Le badge rejoint votre passeport de compétences, vérifiable en un clic.",
  },
] as const;

export const PARTICULIERS_STEPS = [
  {
    n: "01",
    title: "Vous choisissez ou on vous conseille",
    body: "Parcourez le catalogue, ou parlez d’abord avec un conseiller.",
  },
  {
    n: "02",
    title: "Vous choisissez votre format",
    body: "Quelques heures en ligne, ou une semaine intensive à Caen ou à distance en direct.",
  },
  {
    n: "03",
    title: "Vous vous formez",
    body: "À votre rythme pour les modules courts. En petit groupe pour les intensifs.",
  },
  {
    n: "04",
    title: "Vous prouvez vos compétences",
    body: "Un badge vérifiable, ajouté à votre passeport.",
  },
] as const;

export const PARTICULIERS_FINANCE_FAQ = [
  {
    question: "Comment payer une formation courte ?",
    answer:
      "Le paiement se fait en ligne par carte, via la page de commande du catalogue. Les conditions de rétractation pour l’accès immédiat à un contenu en ligne restent à valider avant mise en production — elles ne sont pas tranchées ici.",
  },
  {
    question: "Puis-je utiliser mon CPF ?",
    answer:
      "Uniquement pour les formations intensives enregistrées au RNCP ou au Répertoire spécifique. L’éligibilité est indiquée formation par formation, jamais de façon générale.",
  },
  {
    question: "Et si je finance moi-même une formation intensive ?",
    answer:
      "Un contrat de formation s’applique, avec un délai de rétractation de 10 jours. Aucun paiement n’est exigé avant la fin de ce délai.",
  },
] as const;

export type ParticuliersProjectId =
  | "competences"
  | "metier"
  | "emploi"
  | "activite"
  | "voie";

export type ParticuliersProject = {
  id: ParticuliersProjectId;
  label: string;
  question: string;
  color: string;
  textColor: string;
  kicker: string;
  title: string;
  body: string;
  steps: string[];
  moreLabel: string;
};

export const PARTICULIERS_PROJECTS: ParticuliersProject[] = [
  {
    id: "competences",
    label: "Monter en compétences",
    question: "Ajouter une preuve à votre métier actuel",
    color: "#6E5BFF",
    textColor: "#6E5BFF",
    kicker: "Exemple de parcours",
    title: "Une compétence ciblée, un badge à la clé",
    body: "Vous restez dans votre métier. Vous comblez un écart précis — IA, vente, management — et vous le prouvez.",
    steps: ["Échange avec un conseiller", "Module court ou intensif", "Badge vérifiable"],
    moreLabel: "Voir les parcours →",
  },
  {
    id: "metier",
    label: "Changer de métier",
    question: "Un cap, des preuves, des offres",
    color: "#2D7BE0",
    textColor: "#2D7BE0",
    kicker: "Exemple de parcours",
    title: "Du métier actuel au suivant, avec des preuves",
    body: "Un conseiller pose le cap. Les tests situent le point de départ. La formation comble l’écart. Les badges ouvrent des offres.",
    steps: ["Conseiller", "Tests", "Formation", "Badges et offres d’emploi"],
    moreLabel: "Voir les parcours →",
  },
  {
    id: "emploi",
    label: "Retrouver un emploi",
    question: "Relancer un dossier avec des preuves à jour",
    color: "#1E8E4E",
    textColor: "#1E8E4E",
    kicker: "Exemple de parcours",
    title: "Remettre un dossier à jour, concrètement",
    body: "Des modules courts pour réactiver une compétence, un intensif si le métier a changé, un passeport que l’on peut vérifier.",
    steps: ["Point avec un conseiller", "Formation ciblée", "Passeport à jour"],
    moreLabel: "Voir les parcours →",
  },
  {
    id: "activite",
    label: "Lancer votre activité",
    question: "Les bases pour vendre et livrer",
    color: "#B8862F",
    textColor: "#B8862F",
    kicker: "Exemple de parcours",
    title: "Les compétences pour démarrer, pas un catalogue entier",
    body: "Prospection, no-code, IA appliquée : ce qu’il faut pour lancer, puis le prouver.",
    steps: ["Cadrage du projet", "Modules utiles", "Preuves affichables"],
    moreLabel: "Voir les parcours →",
  },
  {
    id: "voie",
    label: "Trouver votre voie",
    question: "D’abord comprendre, ensuite former",
    color: "#C2456E",
    textColor: "#C2456E",
    kicker: "Exemple de parcours",
    title: "Ne pas choisir une formation au hasard",
    body: "Un échange, des tests, puis seulement la formation qui correspond. Le catalogue vient après le cap.",
    steps: ["Conseiller", "Tests", "Choix de formation"],
    moreLabel: "Voir les parcours →",
  },
];

export function projectCourseLinks(
  courses: TrainingCoursePublic[],
  projectId: ParticuliersProjectId,
): Array<{ title: string; href: string }> {
  const keywords: Record<ParticuliersProjectId, string[]> = {
    competences: ["ia", "management", "vente", "prospection"],
    metier: ["no-code", "ia", "management"],
    emploi: ["prospection", "vente", "communication"],
    activite: ["no-code", "prospection", "ia"],
    voie: ["management", "communication", "comport"],
  };
  const keys = keywords[projectId];
  const scored = courses
    .map((course) => {
      const hay = `${course.title} ${course.domain ?? ""} ${course.slug}`.toLowerCase();
      const score = keys.reduce((acc, key) => (hay.includes(key) ? acc + 1 : acc), 0);
      return { course, score };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score);
  const picked = (scored.length ? scored.map((row) => row.course) : courses).slice(0, 3);
  return picked.map((course) => ({ title: course.title, href: courseDetailHref(course) }));
}

export function parcoursHref(routes: EdgeMarketingRoutes): string {
  return routes.parcours;
}

export type ParticuliersTestimonial = {
  quote: string;
  name: string;
  fromRole: string;
  toRole: string;
  videoUrl?: string | null;
  temoignage_autorise: boolean;
};

export function publishedParticuliersTestimonials(): ParticuliersTestimonial[] {
  return [];
}
