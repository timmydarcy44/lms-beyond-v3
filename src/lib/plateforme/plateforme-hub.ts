import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";

export const PLATEFORME_PAGE_TITLE =
  "Plateforme de compétences : dashboard RH, LMS neuroadapté, Open Badges | Byound";
export const PLATEFORME_PAGE_DESCRIPTION =
  "Une plateforme Byound, un espace par rôle : dashboard RH, apprenant, tuteur, formateur, entreprise d’accueil et Byound Control. Évaluer, former, prouver et piloter les compétences, au même endroit.";

export type PlateformeSpaceId =
  | "rh"
  | "apprenant"
  | "tuteur"
  | "formateur"
  | "accueil"
  | "control";

export type PlateformeSpace = {
  id: PlateformeSpaceId;
  label: string;
  question: string;
  color: string;
  textColor: string;
  audience: string;
  title: string;
  body: string;
  chips: string[];
  moreLabel: string;
  hrefKey: keyof EdgeMarketingRoutes | null;
  badge: string;
  accroche: string;
  gradient: string;
};

export const PLATEFORME_SPACES: PlateformeSpace[] = [
  {
    id: "rh",
    label: "Dashboard RH",
    question: "RH, direction, managers",
    color: "#6E5BFF",
    textColor: "#6E5BFF",
    audience: "RH, direction, managers",
    title: "Dashboard RH",
    body: "Vue d’équipe : métiers, besoins, analyses, suivis individuels et recrutement — sans ressaisir ce que les autres espaces ont déjà produit.",
    chips: ["Métiers et besoins", "Analyse d’équipe", "Entretiens et suivi", "Recrutement"],
    moreLabel: "En savoir plus →",
    hrefKey: "businessDiagnostics",
    badge: "Espace · RH",
    accroche: "Piloter les compétences et le suivi, équipe par équipe.",
    gradient: "linear-gradient(165deg,#2A1F78 0%,#0B1024 100%)",
  },
  {
    id: "apprenant",
    label: "Espace apprenant",
    question: "Salariés, alternants, particuliers",
    color: "#2D7BE0",
    textColor: "#2D7BE0",
    audience: "Salariés, alternants, particuliers",
    title: "Espace apprenant",
    body: "Parcours, compétences, tests et Care : ce que la personne doit faire aujourd’hui, sur web et mobile.",
    chips: ["Mon parcours", "Mes compétences", "Mes tests", "Byound Care"],
    moreLabel: "En savoir plus →",
    hrefKey: null,
    badge: "Espace · apprenant",
    accroche: "Apprendre, suivre sa progression, prouver ce qui est acquis.",
    gradient: "linear-gradient(165deg,#123A78 0%,#0B1024 100%)",
  },
  {
    id: "tuteur",
    label: "Espace tuteur",
    question: "Tuteurs et maîtres d’apprentissage",
    color: "#1E8E4E",
    textColor: "#1E8E4E",
    audience: "Tuteurs et maîtres d’apprentissage",
    title: "Espace tuteur",
    body: "Missions, livrets, évaluations et messages : le tuteur valide sur le terrain, l’apprenant et le CFA le voient.",
    chips: ["Missions", "Livrets", "Évaluations", "Messagerie"],
    moreLabel: "En savoir plus →",
    hrefKey: null,
    badge: "Espace · tuteur",
    accroche: "Valider les missions et le livret, sans tableur parallèle.",
    gradient: "linear-gradient(165deg,#145C3A 0%,#071C12 100%)",
  },
  {
    id: "formateur",
    label: "Espace formateur et expert",
    question: "Formateurs, experts métier",
    color: "#E0703A",
    textColor: "#E0703A",
    audience: "Formateurs, experts métier",
    title: "Espace formateur et expert",
    body: "Cours, planning, émargement, tests et compétences à valider : l’animation pédagogique et l’expertise métier dans le même fil.",
    chips: ["Mes cours", "Planning", "Émargement", "Compétences à valider"],
    moreLabel: "En savoir plus →",
    hrefKey: "formateursExperts",
    badge: "Espace · formateur",
    accroche: "Animer, émarger, valider les preuves de compétence.",
    gradient: "linear-gradient(165deg,#8A3A18 0%,#1C1008 100%)",
  },
  {
    id: "accueil",
    label: "Espace entreprise d’accueil",
    question: "Entreprises qui accueillent des alternants",
    color: "#B8862F",
    textColor: "#B8862F",
    audience: "Entreprises qui accueillent des alternants",
    title: "Espace entreprise d’accueil",
    body: "L’entreprise d’accueil suit l’alternance depuis le dashboard RH (tuteurs, contrats) ; le tuteur a son espace dédié. Pas d’application séparée à installer.",
    chips: ["Tuteurs", "Contrats d’alternance", "Suivi des apprentis", "Missions"],
    moreLabel: "En savoir plus →",
    hrefKey: null,
    badge: "Espace · accueil",
    accroche: "Suivre l’alternance là où RH et tuteur travaillent déjà.",
    gradient: "linear-gradient(165deg,#6B4E14 0%,#1A1206 100%)",
  },
  {
    id: "control",
    label: "Byound Control",
    question: "L’équipe Byound et votre conseiller",
    color: "#C2456E",
    textColor: "#C2456E",
    audience: "L’équipe Byound et votre conseiller",
    title: "Byound Control",
    body: "Le cockpit interne : comptes, demandes, catalogue, Qualiopi. Votre conseiller y voit l’opérationnel pour vous accompagner, pas le dossier clinique Care.",
    chips: ["Demandes entrantes", "Comptes clients", "Catalogue LMS", "Qualiopi"],
    moreLabel: "En savoir plus →",
    hrefKey: null,
    badge: "Espace · Byound",
    accroche: "L’équipe Byound pilote l’accompagnement depuis Control.",
    gradient: "linear-gradient(165deg,#6A1A38 0%,#14080E 100%)",
  },
];

export const PLATEFORME_TRUST = [
  {
    title: "6 espaces connectés",
    body: "RH, apprenant, tuteur, formateur, entreprise d’accueil, Byound Control. Les mêmes données, des vues différentes.",
  },
  {
    title: "Neuroadaptée",
    body: "Mode DYS (police et espacement), lecture audio via Byound AI, quiz, flashcards et jeux après les modules.",
  },
  {
    title: "Open Badges",
    body: "Des compétences vérifiables et partageables, pas seulement une attestation de présence.",
  },
  {
    title: "Données protégées",
    body: "Chacun ne voit que ce qui le concerne. Le détail est dans le tableau ci-dessous.",
  },
];

export const PLATEFORME_LMS_POINTS = [
  {
    title: "Mode DYS en un clic",
    body: "Police adaptée et espacement élargi. Le bouton s’appelle « mode neuro-adapté » dans le lecteur.",
  },
  {
    title: "Lecture audio",
    body: "Byound AI peut générer l’audio de la leçon (réécoute). Les leçons peuvent aussi embarquer un fichier audio.",
  },
  {
    title: "Byound AI répond",
    body: "Reformuler, donner un exemple, produire une fiche de synthèse, depuis le lecteur de leçon.",
  },
  {
    title: "Quiz, flashcards, jeux",
    body: "Après un module : quiz, flashcards et jeux sérieux. La durée des modules n’est pas figée dans le produit.",
  },
];

export const PLATEFORME_CYCLE = [
  {
    n: "1",
    title: "Évaluer",
    body: "Tests comportementaux et métier, diagnostic d’équipe, entretiens importés ou planifiés.",
    hrefKey: "businessDiagnostics" as const,
  },
  {
    n: "2",
    title: "Former",
    body: "LMS neuroadapté, formations IA, vente et management, présentiel, distanciel, en ligne.",
    hrefKey: "businessFormerEquipes" as const,
  },
  {
    n: "3",
    title: "Prouver",
    body: "Open Badges vérifiables, validation par des experts, compétences affichables.",
    hrefKey: "businessOpenBadges" as const,
  },
  {
    n: "4",
    title: "Piloter",
    body: "Tableaux de bord, entretiens de parcours professionnel, indicateurs Qualiopi.",
    hrefKey: "businessTableauxDeBord" as const,
  },
];

export type PrivacyMark = "yes" | "no" | "partial";

export type PrivacyRow = {
  label: string;
  apprenant: PrivacyMark;
  tuteur: PrivacyMark;
  rh: PrivacyMark;
  byound: PrivacyMark;
  note?: string;
};

/** Aligné sur RLS + contrôles d’API (voir rapport d’audit). */
export const PLATEFORME_PRIVACY_ROWS: PrivacyRow[] = [
  {
    label: "Cours",
    apprenant: "yes",
    tuteur: "no",
    rh: "partial",
    byound: "yes",
    note: "Apprenant : ses inscriptions. RH : titres et progression, pas le lecteur de leçon. Tuteur : pas d’accès cours dédié.",
  },
  {
    label: "Progrès et badges",
    apprenant: "yes",
    tuteur: "partial",
    rh: "partial",
    byound: "yes",
    note: "Apprenant : les siens. Tuteur : dernière activité des alternants suivis. RH : suivi d’équipe, pas le wallet complet.",
  },
  {
    label: "Résultats détaillés des tests",
    apprenant: "yes",
    tuteur: "no",
    rh: "partial",
    byound: "yes",
    note: "Apprenant : les siens. RH : synthèse si consentement, pas les réponses brutes. Tuteur : pas les scores.",
  },
  {
    label: "Missions et livret d’alternance",
    apprenant: "yes",
    tuteur: "yes",
    rh: "partial",
    byound: "partial",
    note: "RH : missions et objectifs du collaborateur, pas le livret. Tuteur et apprenant : livret des parties concernées.",
  },
  {
    label: "Entretiens et objectifs",
    apprenant: "yes",
    tuteur: "yes",
    rh: "yes",
    byound: "partial",
    note: "Apprenant : les siens, lorsqu’ils lui sont visibles. Tuteur : entretiens tuteur–alternant. RH : suivi RH.",
  },
  {
    label: "Notes RH internes",
    apprenant: "no",
    tuteur: "no",
    rh: "partial",
    byound: "yes",
    note: "RH / admin_hr : oui. Rôle manager simple : non.",
  },
  {
    label: "Byound Care",
    apprenant: "partial",
    tuteur: "no",
    rh: "no",
    byound: "partial",
    note: "Apprenant : accueil Care et, s’il a un compte patient, son dossier. Byound : prospects, pas les notes cliniques.",
  },
];

export const PLATEFORME_STEPS = [
  {
    n: "01",
    title: "Une démo de 30 minutes",
    body: "On parcourt la plateforme sur vos cas, pas un diaporama générique.",
  },
  {
    n: "02",
    title: "On crée votre espace",
    body: "Organisation, rôles, premiers accès. Votre conseiller reste l’interlocuteur.",
  },
  {
    n: "03",
    title: "Vous importez vos collaborateurs",
    body: "Un fichier, puis des invitations envoyées automatiquement.",
  },
  {
    n: "04",
    title: "On vous accompagne",
    body: "Mise en route, questions, ajustements. Pas un outil laissé sans suite.",
  },
];

export const PLATEFORME_FAQ: { question: string; answer: string }[] = [
  {
    question: "Peut-on utiliser la plateforme sans vos formations ?",
    answer:
      "Les modalités d’usage de la plateforme seule se précisent lors de la démo, selon votre organisation.",
  },
  {
    question: "Où sont nos données ?",
    answer:
      "L’hébergement, la liste des sous-traitants et le contact DPO seront publiés ici dès validation interne. Un conseiller peut déjà vous les transmettre.",
  },
  {
    question: "Combien ça coûte ?",
    answer: "Les tarifs sont présentés sur la page Tarifs.",
  },
];

export const PLATEFORME_FAQ_JSONLD: { question: string; answer: string }[] = [
  {
    question: "Peut-on utiliser la plateforme sans vos formations ?",
    answer:
      "Les modalités d’usage de la plateforme seule se précisent lors de la démo, selon votre organisation.",
  },
  {
    question: "Où sont nos données ?",
    answer:
      "L’hébergement, la liste des sous-traitants et le contact DPO sont transmis sur demande et pendant la démo.",
  },
  {
    question: "Combien ça coûte ?",
    answer: "Les tarifs sont présentés sur la page Tarifs de Byound.",
  },
];
