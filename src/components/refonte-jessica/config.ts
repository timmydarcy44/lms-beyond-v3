export const RDV = "https://perfactive.fr/psychopedagogue/rocquancourt/jessica-contentin";

// Le bandeau et le badge Byound Care : passer à true le 1er janvier 2027, pas avant.
export const AFFICHER_BYOUND_CARE: boolean = false;

// Mettre l'adresse de la page dès qu'elle existe. Tant que c'est null, l'intitulé est masqué.
export const LIEN_MENTIONS_LEGALES: string | null = null;

// Écrire chaque prix sous la forme "00\u00a0€". Tant que c'est null, aucun montant n'est affiché.
export const TARIFS: { nom: string; detail: string; prix: string | null }[] = [
  { nom: "Séance de suivi neuroéducatif", detail: "Stratégies, observation de la progression et ajustements.", prix: null },
  { nom: "Guidance parentale", detail: "Repères et outils concrets pour le quotidien.", prix: null },
  { nom: "Évaluation des stratégies métacognitives", detail: "Repérer comment on apprend, mémorise et s’organise.", prix: null },
  { nom: "Accompagnement à l’orientation", detail: "Compétences, projet, Parcoursup et poursuite d’études.", prix: null },
  { nom: "Parcours pédagogiques individualisés", detail: "Autour d’un objectif, d’un examen ou d’un diplôme.", prix: null },
];
