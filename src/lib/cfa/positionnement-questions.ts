import { MEM_SKILLS, NTC_SKILLS, type AlternativeSkillBlock } from "@/lib/ecole/alternative-bts";
import type { AssessmentQuestion } from "@/lib/formation-assessments/types";
import type { CfaSpecialization } from "@/lib/cfa-applications";

export type PositionnementTitre = "ntc" | "mem" | "rem" | "rdc" | "rpms" | "sama";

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
    items: ["Conduite du changement", "Outils numériques", "Amélioration continue"],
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
    items: ["Canaux d’acquisition", "Expérimentations", "Mesure du ROI"],
  },
];

const RPMS_SKILLS: AlternativeSkillBlock[] = [
  {
    number: "01",
    title: "Pilotage médico-social",
    items: ["Organisation du service", "Parcours usager", "Qualité et risques", "Coordination des équipes"],
  },
];

const SAMA_SKILLS: AlternativeSkillBlock[] = [
  {
    number: "01",
    title: "Secrétariat médico-social",
    items: ["Accueil et orientation", "Dossier usager", "Planning et coordination", "Confidentialité"],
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

export function buildPositionnementQuestions(titre: PositionnementTitre): AssessmentQuestion[] {
  const questions: AssessmentQuestion[] = [
    {
      id: "intro",
      type: "section",
      prompt: `Test de positionnement — ${TITRE_LABELS[titre]}`,
      sectionLabel: "Pour chaque compétence, indiquez votre niveau actuel.",
    },
  ];
  let n = 0;
  for (const block of SKILLS[titre]) {
    questions.push({
      id: `sec-${block.number}`,
      type: "section",
      prompt: block.title,
      sectionLabel: `Bloc ${block.number}`,
    });
    for (const item of block.items) {
      n += 1;
      questions.push({
        id: `q${n}`,
        type: "scale",
        prompt: item,
        min: 1,
        max: 5,
        labels: ["Débutant", "Autonome"],
        required: true,
      });
      if (n >= 16) return questions;
    }
  }
  return questions;
}
