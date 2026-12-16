import { MEM_SKILLS, NTC_SKILLS, type AlternativeSkillBlock } from "@/lib/ecole/alternative-bts";
import type { AssessmentQuestion } from "@/lib/formation-assessments/types";
import type { CfaSpecialization } from "@/lib/cfa-applications";
import {
  POSITIONNEMENT_BANK,
  SECTION_LABELS,
  type PositionnementBankSection,
  type PositionnementTitre,
} from "@/lib/cfa/positionnement-question-bank";

export type { PositionnementTitre };

const REM_SKILLS: AlternativeSkillBlock[] = [
  {
    number: "01",
    title: "Pilotage d’équipe",
    items: ["Objectifs et priorités", "Animation managériale", "Feedback et développement", "Organisation du travail"],
  },
  {
    number: "02",
    title: "Performance",
    items: ["Indicateurs et reporting", "Analyse des écarts", "Plan d’actions", "Suivi budgétaire"],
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
    items: ["Prospection", "Qualification", "Pipeline commercial", "Négociation"],
  },
  {
    number: "02",
    title: "Partenariats",
    items: ["Cartographie des acteurs", "Proposition de valeur", "Suivi des comptes"],
  },
  {
    number: "03",
    title: "Croissance",
    items: ["Canaux d’acquisition", "Expérimentations", "Mesure du ROI", "Alignement marketing-ventes"],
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
      "Budget de service",
      "Accueil des familles",
      "Droit des usagers",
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
      "Secret professionnel",
      "Gestion documentaire",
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
  if (c.includes("rpms") || c.includes("medico") || c.includes("médico")) return "rpms";
  if (c.includes("ntc")) return "ntc";
  return "ntc";
}

export function titreFromCursus(code?: string | null, name?: string | null): PositionnementTitre {
  const fromCode = titreFromCursusCode(code);
  if (fromCode !== "ntc" || String(code ?? "").toLowerCase().includes("ntc")) return fromCode;
  const n = String(name ?? "").toLowerCase();
  if (n.includes("mem")) return "mem";
  if (n.includes("rdc")) return "rdc";
  if (n.includes("rem")) return "rem";
  if (n.includes("sama") || n.includes("secrétariat") || n.includes("secretariat")) return "sama";
  if (n.includes("rpms") || n.includes("médico") || n.includes("medico")) return "rpms";
  if (n.includes("ntc")) return "ntc";
  return fromCode;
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

export const MIN_POSITIONNEMENT_QUESTIONS = 10;
export const MAX_POSITIONNEMENT_QUESTIONS = 15;

export function scaleQuestionCount(questions: AssessmentQuestion[]): number {
  return questions.filter((question) => question.type !== "section").length;
}

/** Ancien gabarit : une échelle par compétence, sans QCM métier / secteur. */
export function isLegacyScalePositionnement(questions: AssessmentQuestion[]): boolean {
  const asked = questions.filter((question) => question.type !== "section");
  return asked.length > 0 && asked.every((question) => question.type === "scale");
}

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function shuffleOptions(seed: string, options: string[]): string[] {
  const out = [...options];
  let hash = hashSeed(seed);
  for (let i = out.length - 1; i > 0; i -= 1) {
    hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
    const j = hash % (i + 1);
    const current = out[i]!;
    out[i] = out[j]!;
    out[j] = current;
  }
  return out;
}

function familyTitles(titre: PositionnementTitre): string[] {
  const titles = SKILLS[titre].map((block) => block.title);
  while (titles.length < 3) titles.push("Socle professionnel");
  return titles.slice(0, 3);
}

function pushChoice(
  questions: AssessmentQuestion[],
  id: string,
  prompt: string,
  options: string[],
  section: PositionnementBankSection,
) {
  questions.push({
    id,
    type: "single",
    prompt,
    options: shuffleOptions(id, options),
    sectionLabel: SECTION_LABELS[section],
    required: true,
  });
}

/** 10 à 15 QCM : culture générale, secteur, métier — issus du référentiel du titre. */
export function buildPositionnementQuestions(
  titre: PositionnementTitre,
  extraItems: string[] = [],
): AssessmentQuestion[] {
  const questions: AssessmentQuestion[] = [
    {
      id: "intro",
      type: "section",
      prompt: `Test de positionnement — ${TITRE_LABELS[titre]}`,
      sectionLabel: "Culture générale, secteur et métier. 10 à 15 questions, sans note affichée.",
    },
  ];

  let lastSection: PositionnementBankSection | null = null;
  for (const item of POSITIONNEMENT_BANK[titre]) {
    if (item.section !== lastSection) {
      questions.push({
        id: `sec-${item.section}`,
        type: "section",
        prompt: SECTION_LABELS[item.section],
        sectionLabel: SECTION_LABELS[item.section],
      });
      lastSection = item.section;
    }
    pushChoice(questions, item.id, item.prompt, item.options, item.section);
  }

  const families = familyTitles(titre);
  const distractors = [...families, "Un savoir-être uniquement personnel"];
  const extras = extraItems.map((item) => item.trim()).filter(Boolean);
  const seen = new Set<string>();
  let extraIndex = 0;
  for (const item of extras) {
    if (scaleQuestionCount(questions) >= MAX_POSITIONNEMENT_QUESTIONS) break;
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    extraIndex += 1;
    if (extraIndex === 1) {
      questions.push({
        id: "sec-modules",
        type: "section",
        prompt: "Modules du cursus",
        sectionLabel: "Référentiel du cursus",
      });
    }
    pushChoice(
      questions,
      `mod-${extraIndex}`,
      `Dans le référentiel de ce cursus, « ${item} » relève plutôt de :`,
      distractors.slice(0, 4),
      "metier",
    );
  }

  while (scaleQuestionCount(questions) > MAX_POSITIONNEMENT_QUESTIONS) {
    let removed = false;
    for (let i = questions.length - 1; i >= 0; i -= 1) {
      if (questions[i]?.type !== "single") continue;
      questions.splice(i, 1);
      removed = true;
      break;
    }
    if (!removed) break;
  }

  return questions;
}
