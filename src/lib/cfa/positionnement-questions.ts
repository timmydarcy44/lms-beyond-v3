import { MEM_SKILLS, NTC_SKILLS, type AlternativeSkillBlock } from "@/lib/ecole/alternative-bts";
import type { AssessmentQuestion } from "@/lib/formation-assessments/types";
import type { CfaSpecialization } from "@/lib/cfa-applications";

export type PositionnementTitre = "ntc" | "mem" | "rem" | "rdc" | "rpms" | "sama";

const REM_SKILLS: AlternativeSkillBlock[] = [
  {
    number: "01",
    title: "Pilotage d’équipe",
    items: [
      "Objectifs et priorités",
      "Animation managériale",
      "Feedback et développement",
      "Organisation du travail",
      "Délégation",
      "Conduite de réunion",
    ],
  },
  {
    number: "02",
    title: "Performance",
    items: ["Indicateurs et reporting", "Analyse des écarts", "Plan d’actions", "Suivi budgétaire", "Prise de décision"],
  },
  {
    number: "03",
    title: "Transformation",
    items: ["Conduite du changement", "Outils numériques", "Amélioration continue", "Gestion des conflits"],
  },
];

const RDC_SKILLS: AlternativeSkillBlock[] = [
  {
    number: "01",
    title: "Acquisition",
    items: ["Prospection", "Qualification", "Pipeline commercial", "Négociation", "Closing"],
  },
  {
    number: "02",
    title: "Partenariats",
    items: ["Cartographie des acteurs", "Proposition de valeur", "Suivi des comptes", "Account-based"],
  },
  {
    number: "03",
    title: "Croissance",
    items: [
      "Canaux d’acquisition",
      "Expérimentations",
      "Mesure du ROI",
      "Alignement marketing-ventes",
      "Brief et preuve sociale",
      "Mesure d’attribution",
    ],
  },
];

const RPMS_SKILLS: AlternativeSkillBlock[] = [
  {
    number: "01",
    title: "Pilotage médico-social",
    items: [
      "Organisation du service",
      "Parcours usager",
      "Qualité et risques",
      "Coordination des équipes",
      "RH de proximité",
      "Gestion administrative",
      "Relation partenaires",
      "Budget de service",
      "Communication interne",
      "Droit du travail de base",
      "Qualité de vie au travail",
      "Tableaux de bord",
      "Gestion des stocks",
      "Accueil des familles",
      "Traçabilité des actes",
    ],
  },
];

const SAMA_SKILLS: AlternativeSkillBlock[] = [
  {
    number: "01",
    title: "Secrétariat médico-social",
    items: [
      "Accueil et orientation",
      "Dossier usager",
      "Planning et coordination",
      "Confidentialité",
      "Prise de rendez-vous",
      "Courrier et e-mails",
      "Logiciels métier",
      "Secret professionnel",
      "Accueil téléphonique",
      "Gestion des agendas",
      "Facturation",
      "Orientation des publics",
      "Gestion documentaire",
      "Relation avec les prescripteurs",
      "Traçabilité",
    ],
  },
];

const SKILLS: Record<PositionnementTitre, AlternativeSkillBlock[]> = {
  ntc: NTC_SKILLS,
  mem: MEM_SKILLS,
  rem: REM_SKILLS,
  rdc: RDC_SKILLS,
  rpms: RPMS_SKILLS,
  sama: SAMA_SKILLS,
};

export const TITRE_LABELS: Record<PositionnementTitre, string> = {
  ntc: "NTC · Négociateur technico-commercial",
  mem: "MEM · Management en magasin",
  rem: "REM · Management",
  rdc: "RDC · Business development",
  rpms: "RPMS · Pilotage médico-social",
  sama: "SAMA · Secrétariat médico-social",
};

export function titreFromCursusCode(code: string | null | undefined): PositionnementTitre {
  const c = String(code ?? "").toLowerCase();
  if (c.includes("mem")) return "mem";
  if (c.includes("rdc")) return "rdc";
  if (c.includes("rem")) return "rem";
  if (c.includes("sama")) return "sama";
  if (c.includes("rpms")) return "rpms";
  if (c.includes("ntc")) return "ntc";
  return "ntc";
}

export function titreFromSpecialization(value: string | null | undefined): PositionnementTitre {
  const spec = String(value ?? "") as CfaSpecialization;
  if (["product_builder", "ai_business", "sport_business", "real_estate"].includes(spec)) return "ntc";
  if (["retail_experience", "merchandising", "luxury_premium", "sport_retail"].includes(spec)) return "mem";
  if (["ai_management", "business_performance", "transition_innovation"].includes(spec)) return "rem";
  if (["growth_acquisition", "entrepreneurship", "international_business", "strategic_partnerships"].includes(spec)) {
    return "rdc";
  }
  if (spec === "sama_medico_social") return "sama";
  return "rpms";
}

export const MIN_POSITIONNEMENT_QUESTIONS = 15;

export function scaleQuestionCount(questions: AssessmentQuestion[]): number {
  return questions.filter((question) => question.type !== "section").length;
}

function pushScale(questions: AssessmentQuestion[], n: number, prompt: string) {
  questions.push({
    id: `q${n}`,
    type: "scale",
    prompt,
    min: 1,
    max: 5,
    labels: ["Débutant", "Autonome"],
    required: true,
  });
}

/** Questions issues du référentiel du titre, plus les modules du cursus, au moins 15. */
export function buildPositionnementQuestions(
  titre: PositionnementTitre,
  extraItems: string[] = [],
): AssessmentQuestion[] {
  const questions: AssessmentQuestion[] = [
    {
      id: "intro",
      type: "section",
      prompt: `Test de positionnement — ${TITRE_LABELS[titre]}`,
      sectionLabel: "Pour chaque compétence du référentiel, indiquez votre niveau actuel.",
    },
  ];
  const seen = new Set<string>();
  let n = 0;
  for (const block of SKILLS[titre]) {
    questions.push({
      id: `sec-${block.number}`,
      type: "section",
      prompt: block.title,
      sectionLabel: `Bloc ${block.number}`,
    });
    for (const item of block.items) {
      const key = item.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      n += 1;
      pushScale(questions, n, item);
    }
  }
  const extras = extraItems.map((item) => item.trim()).filter((item) => item && !seen.has(item.toLowerCase()));
  if (extras.length) {
    questions.push({
      id: "sec-modules",
      type: "section",
      prompt: "Modules du cursus",
      sectionLabel: "Référentiel du cursus",
    });
    for (const item of extras) {
      seen.add(item.toLowerCase());
      n += 1;
      pushScale(questions, n, item);
    }
  }
  if (n < MIN_POSITIONNEMENT_QUESTIONS) {
    questions.push({
      id: "sec-socle",
      type: "section",
      prompt: "Socle professionnel",
      sectionLabel: "Complément référentiel",
    });
    const pad = [
      "Organisation personnelle",
      "Communication écrite",
      "Communication orale",
      "Travail en équipe",
      "Respect des délais",
      "Utilisation des outils numériques",
      "Analyse d’une situation professionnelle",
      "Relation avec un client ou un usager",
    ];
    for (const item of pad) {
      if (n >= MIN_POSITIONNEMENT_QUESTIONS) break;
      const key = item.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      n += 1;
      pushScale(questions, n, item);
    }
  }
  return questions;
}
