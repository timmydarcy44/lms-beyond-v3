export type SoftSkillFamilyId = "relation" | "soi" | "penser" | "action";

export type SoftSkillReferentialEntry = {
  id: number;
  slug: string;
  title: string;
  family: SoftSkillFamilyId;
  definition: string;
  examples: string[];
  notToConfuse?: string;
  aliases: string[];
};

export const SOFT_SKILL_FAMILIES: Array<{ id: SoftSkillFamilyId; number: string; title: string; lead: string }> = [
  {
    id: "relation",
    number: "01",
    title: "Relation aux autres",
    lead: "Comment la personne échange et coopère avec les autres.",
  },
  {
    id: "soi",
    number: "02",
    title: "Rapport à soi",
    lead: "Comment la personne se connaît, se régule et tient dans la durée.",
  },
  {
    id: "penser",
    number: "03",
    title: "Façon de penser",
    lead: "Comment la personne analyse, juge et imagine.",
  },
  {
    id: "action",
    number: "04",
    title: "Passage à l’action",
    lead: "Comment la personne s’organise, s’engage et entraîne les autres.",
  },
];

export const SOFT_SKILLS_REFERENTIAL: SoftSkillReferentialEntry[] = [
  {
    id: 1,
    slug: "communication",
    title: "Communication",
    family: "relation",
    definition:
      "Transmettre une information, une idée ou un message de façon claire, structurée et adaptée à son interlocuteur, à l’oral comme à l’écrit.",
    examples: [
      "Va à l’essentiel et se fait comprendre du premier coup",
      "Adapte son vocabulaire et son canal (mail, oral, réunion) à la personne en face",
      "Vérifie que le message a bien été compris",
    ],
    aliases: ["communication interpersonnelle", "communication"],
  },
  {
    id: 2,
    slug: "ecoute",
    title: "Écoute",
    family: "relation",
    definition:
      "Accorder une attention réelle à ce que dit l’autre, sans l’interrompre ni préparer sa réponse, pour comprendre son message et ses besoins.",
    examples: [
      "Laisse l’autre aller au bout de son propos",
      "Reformule pour vérifier qu’il a bien compris",
      "Pose des questions pour aller plus loin",
    ],
    notToConfuse: "Écouter, c’est comprendre ce que l’autre dit ; l’empathie, c’est comprendre ce qu’il ressent.",
    aliases: ["écoute", "ecoute", "écoute active", "ecoute active"],
  },
  {
    id: 3,
    slug: "empathie",
    title: "Empathie",
    family: "relation",
    definition:
      "Percevoir et comprendre les émotions, le point de vue et la situation de l’autre, et en tenir compte dans sa manière d’agir.",
    examples: [
      "Repère quand un collègue ou un client est en difficulté",
      "Prend en compte le ressenti de l’autre avant de répondre",
      "Évite de juger une réaction sans en comprendre la cause",
    ],
    aliases: ["empathie"],
  },
  {
    id: 4,
    slug: "gestion-des-conflits",
    title: "Gestion des conflits",
    family: "relation",
    definition:
      "Désamorcer une tension ou un désaccord en cherchant une solution acceptable pour chacun, plutôt que de l’éviter ou de l’aggraver.",
    examples: [
      "Aborde un désaccord tôt, calmement et en face",
      "Distingue les faits des émotions et des personnes",
      "Cherche un terrain d’entente plutôt qu’un gagnant",
    ],
    aliases: ["gestion des conflits"],
  },
  {
    id: 5,
    slug: "collaboration",
    title: "Collaboration",
    family: "relation",
    definition:
      "Travailler avec d’autres vers un objectif commun en partageant l’information, en s’entraidant et en respectant le rôle de chacun.",
    examples: [
      "Partage spontanément l’information utile à l’équipe",
      "Propose son aide et accepte celle des autres",
      "Fait passer l’objectif collectif avant son intérêt personnel",
    ],
    aliases: ["collaboration", "collaboration et travail en equipe", "collaboration et travail en équipe", "travail en equipe"],
  },
  {
    id: 6,
    slug: "intelligence-emotionnelle",
    title: "Intelligence émotionnelle",
    family: "soi",
    definition:
      "Identifier ses propres émotions et celles des autres, comprendre leur effet sur les comportements et s’en servir pour agir de façon juste.",
    examples: [
      "Sait nommer ce qu’il ressent dans une situation tendue",
      "Ne laisse pas une émotion dicter une décision",
      "Ajuste son attitude à l’état émotionnel de ses interlocuteurs",
    ],
    notToConfuse:
      "L’intelligence émotionnelle couvre toutes les émotions ; la gestion du stress en est une application à la pression.",
    aliases: ["intelligence emotionnelle", "intelligence émotionnelle"],
  },
  {
    id: 7,
    slug: "gestion-du-stress",
    title: "Gestion du stress",
    family: "soi",
    definition:
      "Garder son calme et son efficacité face à la pression, à l’urgence ou à l’imprévu, et récupérer après une période intense.",
    examples: [
      "Reste posé et lucide quand la charge augmente",
      "Priorise au lieu de se disperser dans l’urgence",
      "Connaît ses signaux d’alerte et sait souffler",
    ],
    aliases: ["gestion du stress"],
  },
  {
    id: 8,
    slug: "confiance-en-soi",
    title: "Confiance en soi",
    family: "soi",
    definition:
      "Croire en sa capacité à réussir une tâche ou à faire face à une situation, ce qui permet d’oser, de s’exprimer et de s’affirmer.",
    examples: [
      "Prend la parole et défend son point de vue avec assurance",
      "Ose se lancer sur une mission nouvelle",
      "Accepte la critique sans se sentir remis en cause",
    ],
    aliases: ["confiance en soi"],
  },
  {
    id: 9,
    slug: "adaptabilite",
    title: "Adaptabilité",
    family: "soi",
    definition:
      "Ajuster sa façon de travailler face au changement : nouvelles consignes, nouveaux outils, nouveaux interlocuteurs ou contextes.",
    examples: [
      "Accepte un changement d’organisation sans blocage durable",
      "Prend en main rapidement un nouvel outil ou une nouvelle méthode",
      "Modifie son approche quand elle ne fonctionne pas",
    ],
    aliases: ["adaptabilite", "adaptabilité"],
  },
  {
    id: 10,
    slug: "perseverance",
    title: "Persévérance",
    family: "soi",
    definition:
      "Maintenir son effort et son engagement dans la durée, malgré les obstacles, les échecs ou le manque de résultats immédiats.",
    examples: [
      "Va au bout de ce qu’il entreprend",
      "Rebondit après un échec plutôt que d’abandonner",
      "Garde la même exigence sur les tâches longues ou répétitives",
    ],
    aliases: ["perseverance", "persévérance"],
  },
  {
    id: 11,
    slug: "resolution-de-problemes",
    title: "Résolution de problèmes",
    family: "penser",
    definition:
      "Analyser une difficulté pour en trouver les causes, puis construire et mettre en œuvre une solution efficace.",
    examples: [
      "Cherche la cause d’un problème avant de le corriger",
      "Envisage plusieurs pistes avant d’en choisir une",
      "Vérifie que la solution a vraiment réglé le problème",
    ],
    aliases: ["resolution de problemes", "résolution de problèmes", "résolution des problèmes", "resolution des problemes"],
  },
  {
    id: 12,
    slug: "prise-de-decision",
    title: "Prise de décision",
    family: "penser",
    definition:
      "Faire un choix dans un délai raisonnable, à partir des informations disponibles, en assumant ses conséquences.",
    examples: [
      "Tranche au lieu de reporter indéfiniment",
      "Pèse les avantages et les risques avant de choisir",
      "Explique et assume sa décision",
    ],
    notToConfuse: "La résolution de problèmes cherche des solutions ; la prise de décision choisit entre elles.",
    aliases: ["prise de decision", "prise de décision"],
  },
  {
    id: 13,
    slug: "esprit-critique",
    title: "Esprit critique",
    family: "penser",
    definition:
      "Examiner une information, une idée ou une consigne avec recul : vérifier sa source, sa logique et ses limites avant de l’accepter.",
    examples: [
      "Vérifie une information avant de la relayer",
      "Distingue un fait d’une opinion",
      "Pose des questions constructives plutôt que d’appliquer sans comprendre",
    ],
    aliases: ["esprit critique"],
  },
  {
    id: 14,
    slug: "creativite",
    title: "Créativité",
    family: "penser",
    definition:
      "Produire des idées nouvelles ou des approches originales pour répondre à un besoin, améliorer une pratique ou résoudre un problème.",
    examples: [
      "Propose des idées d’amélioration",
      "Sort des façons de faire habituelles quand c’est utile",
      "Combine des éléments existants pour créer quelque chose de neuf",
    ],
    aliases: ["creativite", "créativité"],
  },
  {
    id: 15,
    slug: "ouverture-desprit",
    title: "Ouverture d’esprit",
    family: "penser",
    definition:
      "Accueillir avec curiosité des idées, des méthodes ou des points de vue différents des siens, sans les rejeter d’emblée.",
    examples: [
      "Écoute un avis contraire jusqu’au bout",
      "Accepte de changer d’avis face à de bons arguments",
      "S’intéresse à d’autres métiers, cultures ou façons de faire",
    ],
    aliases: ["ouverture d esprit", "ouverture d'esprit", "ouverture d’esprit"],
  },
  {
    id: 16,
    slug: "leadership",
    title: "Leadership",
    family: "action",
    definition:
      "Donner une direction, mobiliser et faire progresser les autres vers un objectif, avec ou sans position hiérarchique.",
    examples: [
      "Embarque les autres sur un projet ou une idée",
      "Donne l’exemple par son comportement",
      "Fait grandir les personnes autour de lui",
    ],
    aliases: ["leadership"],
  },
  {
    id: 17,
    slug: "gestion-du-temps",
    title: "Gestion du temps",
    family: "action",
    definition:
      "Répartir son temps entre ses tâches selon leur importance et leur urgence, pour respecter les délais sans s’épuiser.",
    examples: [
      "Respecte les échéances fixées",
      "Distingue l’urgent de l’important",
      "Estime de façon réaliste le temps nécessaire à une tâche",
    ],
    notToConfuse: "La gestion du temps porte sur les délais ; l’organisation porte sur la méthode et les ressources.",
    aliases: ["gestion du temps"],
  },
  {
    id: 18,
    slug: "organisation",
    title: "Organisation",
    family: "action",
    definition:
      "Structurer son travail, ses outils et ses informations avec méthode, pour être efficace et pouvoir rendre compte.",
    examples: [
      "Planifie les étapes d’une mission avant de commencer",
      "Tient ses dossiers et outils à jour et retrouvables",
      "Anticipe les besoins (matériel, informations, personnes)",
    ],
    aliases: ["organisation", "sens de l organisation", "sens de l'organisation", "sens de l’organisation"],
  },
  {
    id: 19,
    slug: "proactivite",
    title: "Proactivité",
    family: "action",
    definition:
      "Agir par anticipation et de sa propre initiative, sans attendre qu’on le demande, pour prévenir un problème ou saisir une opportunité.",
    examples: [
      "Signale un risque avant qu’il ne devienne un problème",
      "Propose des actions sans attendre de consigne",
      "Prend en charge ce qui relève de son périmètre",
    ],
    notToConfuse: "La proactivité concerne sa propre action ; le leadership consiste à entraîner les autres.",
    aliases: ["proactivite", "proactivité"],
  },
  {
    id: 20,
    slug: "responsabilite",
    title: "Responsabilité",
    family: "action",
    definition:
      "Assumer ses engagements, ses choix et leurs conséquences, y compris ses erreurs, et tenir parole.",
    examples: [
      "Fait ce qu’il a dit qu’il ferait",
      "Reconnaît ses erreurs et cherche à les réparer",
      "Ne rejette pas la faute sur les autres ou les circonstances",
    ],
    aliases: ["responsabilite", "responsabilité", "sens des responsabilites", "sens des responsabilités"],
  },
];

function normalizeSkillLabel(value: string): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const BY_NORMALIZED = new Map<string, SoftSkillReferentialEntry>();
for (const entry of SOFT_SKILLS_REFERENTIAL) {
  BY_NORMALIZED.set(normalizeSkillLabel(entry.title), entry);
  BY_NORMALIZED.set(normalizeSkillLabel(entry.slug.replace(/-/g, " ")), entry);
  for (const alias of entry.aliases) {
    BY_NORMALIZED.set(normalizeSkillLabel(alias), entry);
  }
}

export function findSoftSkillReferential(label: string | null | undefined): SoftSkillReferentialEntry | null {
  const key = normalizeSkillLabel(String(label ?? ""));
  if (!key) return null;
  return BY_NORMALIZED.get(key) ?? null;
}

export function softSkillsByFamily(family: SoftSkillFamilyId): SoftSkillReferentialEntry[] {
  return SOFT_SKILLS_REFERENTIAL.filter((entry) => entry.family === family);
}
