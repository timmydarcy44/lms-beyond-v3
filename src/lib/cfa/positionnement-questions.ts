import type { AssessmentQuestion } from "@/lib/formation-assessments/types";
import type { CfaSpecialization } from "@/lib/cfa-applications";
import { examToQuestions, POSITIONNEMENT_TOTAL, type PositionnementTitre } from "@/lib/cfa/positionnement-exam";
import { POSITIONNEMENT_EXAMS } from "@/lib/cfa/positionnement-exams";

export type { PositionnementTitre };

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

export const MIN_POSITIONNEMENT_QUESTIONS = POSITIONNEMENT_TOTAL;
export const MAX_POSITIONNEMENT_QUESTIONS = POSITIONNEMENT_TOTAL;

export function scaleQuestionCount(questions: AssessmentQuestion[]): number {
  return questions.filter((question) => question.type !== "section").length;
}

/** Ancien gabarit (échelles ou QCM court sans barème). */
export function isLegacyScalePositionnement(questions: AssessmentQuestion[]): boolean {
  const asked = questions.filter((question) => question.type !== "section");
  if (asked.length === 0) return false;
  if (asked.every((question) => question.type === "scale")) return true;
  return asked.length !== POSITIONNEMENT_TOTAL || asked.some((question) => !question.correct);
}

export function positionnementTitleFor(titre: PositionnementTitre): string {
  return POSITIONNEMENT_EXAMS[titre].titre;
}

/** QCM officiel : 4 parties, 40 questions, 1 point par bonne réponse. */
export function buildPositionnementQuestions(
  titre: PositionnementTitre,
  _extraItems: string[] = [],
): AssessmentQuestion[] {
  return examToQuestions(POSITIONNEMENT_EXAMS[titre]);
}
