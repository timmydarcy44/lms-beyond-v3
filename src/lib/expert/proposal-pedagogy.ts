import {
  QUALIOPI_MODALITY_DETAIL_OPTIONS,
  QUALIOPI_PEDAGOGICAL_MODALITIES,
} from "@/lib/training-courses/qualiopi-fiche";

export const PROPOSAL_OUTCOME_LEVELS = [
  { id: "debutant", label: "Débutant" },
  { id: "intermediaire", label: "Intermédiaire" },
  { id: "confirme", label: "Confirmé" },
  { id: "expert", label: "Expert" },
] as const;

export type ProposalOutcomeLevel = (typeof PROPOSAL_OUTCOME_LEVELS)[number]["id"];

export const PROPOSAL_SKILL_EVALUATIONS = [
  "Évaluation pratique",
  "Cas pratique",
  "Mise en situation",
  "Quiz + exercice",
] as const;

export const PROPOSAL_PEDAGOGY_METHODS = [
  "Apports théoriques",
  "Mises en situation",
  "Études de cas",
  "Ateliers en sous-groupes",
  "Quiz de validation",
  "Feedbacks individualisés",
] as const;

export const PROPOSAL_BADGE_SETUP_EUR = 250;

export const PROPOSAL_ATTESTATION_LABEL = "Attestation de fin de formation";

export type ProposalSkillRow = {
  skill: string;
  level: number;
  evaluation: string;
};

export type ProposalPedagogy = {
  outcomeLevel: ProposalOutcomeLevel | "";
  skills: ProposalSkillRow[];
  pedagogicalModality: string;
  pedagogicalModalityDetail: string;
  methods: string[];
  recognition: "attestation" | "badge_request";
};

export function emptyProposalSkill(): ProposalSkillRow {
  return { skill: "", level: 3, evaluation: "Mise en situation" };
}

export function emptyProposalPedagogy(): ProposalPedagogy {
  return {
    outcomeLevel: "",
    skills: [emptyProposalSkill()],
    pedagogicalModality: "",
    pedagogicalModalityDetail: "",
    methods: [],
    recognition: "attestation",
  };
}

function clip(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

export function parseProposalPedagogy(value: unknown): ProposalPedagogy {
  const base = emptyProposalPedagogy();
  if (!value || typeof value !== "object") return base;
  const row = value as Record<string, unknown>;
  const outcome = String(row.outcomeLevel ?? "");
  const skillsRaw = Array.isArray(row.skills) ? row.skills : [];
  const skills = skillsRaw
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const skill = clip((item as Record<string, unknown>).skill, 180);
      if (!skill) return null;
      const level = Number((item as Record<string, unknown>).level);
      const evaluation = clip((item as Record<string, unknown>).evaluation, 80);
      return {
        skill,
        level: Number.isFinite(level) ? Math.max(1, Math.min(5, Math.round(level))) : 3,
        evaluation: PROPOSAL_SKILL_EVALUATIONS.includes(evaluation as (typeof PROPOSAL_SKILL_EVALUATIONS)[number])
          ? evaluation
          : "Mise en situation",
      };
    })
    .filter((item): item is ProposalSkillRow => Boolean(item))
    .slice(0, 12);
  const modality = clip(row.pedagogicalModality, 40);
  const detail = clip(row.pedagogicalModalityDetail, 800);
  const methods = Array.isArray(row.methods)
    ? row.methods.map((item) => clip(item, 80)).filter((item) => PROPOSAL_PEDAGOGY_METHODS.includes(item as (typeof PROPOSAL_PEDAGOGY_METHODS)[number])).slice(0, 8)
    : [];
  return {
    outcomeLevel: PROPOSAL_OUTCOME_LEVELS.some((item) => item.id === outcome) ? (outcome as ProposalOutcomeLevel) : "",
    skills: skills.length ? skills : [emptyProposalSkill()],
    pedagogicalModality: QUALIOPI_PEDAGOGICAL_MODALITIES.some((item) => item.id === modality) ? modality : "",
    pedagogicalModalityDetail: QUALIOPI_MODALITY_DETAIL_OPTIONS.some((item) => item.text === detail) ? detail : detail,
    methods,
    recognition: row.recognition === "badge_request" ? "badge_request" : "attestation",
  };
}

export function pedagogyIsComplete(pedagogy: ProposalPedagogy) {
  return Boolean(
    pedagogy.outcomeLevel &&
      pedagogy.skills.some((row) => row.skill.trim()) &&
      pedagogy.pedagogicalModality &&
      pedagogy.pedagogicalModalityDetail &&
      pedagogy.methods.length,
  );
}

export function pedagogyError(pedagogy: ProposalPedagogy) {
  if (!pedagogy.outcomeLevel) return "Indiquez le niveau attendu en fin de formation.";
  if (!pedagogy.skills.some((row) => row.skill.trim())) return "Ajoutez au moins une compétence développée.";
  if (!pedagogy.pedagogicalModality) return "Choisissez la modalité pédagogique.";
  if (!pedagogy.pedagogicalModalityDetail) return "Choisissez la description des modalités.";
  if (!pedagogy.methods.length) return "Choisissez au moins une méthode pédagogique.";
  return null;
}

const DETAIL_BY_MODALITY: Record<string, string> = {
  presentiel: "standard_atelier",
  distanciel_synchrone: "standard_coaching",
  elearning_asynchrone: "elearning_asynchrone",
  mixte: "standard_mixte",
};

function detailTextFromId(id: string) {
  return QUALIOPI_MODALITY_DETAIL_OPTIONS.find((item) => item.id === id)?.text ?? "";
}

/** Normalise une réponse Byound AI (sans toucher à la reconnaissance payante). */
export function pedagogyFromAiDraft(
  value: unknown,
  recognition: ProposalPedagogy["recognition"],
): ProposalPedagogy | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const parsed = parseProposalPedagogy({
    ...row,
    recognition,
    pedagogicalModalityDetail:
      typeof row.pedagogicalModalityDetail === "string" && row.pedagogicalModalityDetail.trim()
        ? row.pedagogicalModalityDetail
        : detailTextFromId(String(row.pedagogicalModalityDetailId ?? "")),
  });
  if (!parsed.pedagogicalModalityDetail && parsed.pedagogicalModality) {
    parsed.pedagogicalModalityDetail = detailTextFromId(DETAIL_BY_MODALITY[parsed.pedagogicalModality] ?? "");
  }
  if (pedagogyError(parsed)) return null;
  return parsed;
}

export function outcomeLevelLabel(id: string | null | undefined) {
  return PROPOSAL_OUTCOME_LEVELS.find((item) => item.id === id)?.label ?? "";
}

export function recognitionPublicLabel(pedagogy: Pick<ProposalPedagogy, "recognition">) {
  return PROPOSAL_ATTESTATION_LABEL;
}

export function skillRowsForPublic(pedagogy: ProposalPedagogy) {
  const recognition = recognitionPublicLabel(pedagogy);
  return pedagogy.skills
    .filter((row) => row.skill.trim())
    .map((row) => ({
      skill: row.skill,
      level: row.level,
      evaluation: row.evaluation,
      recognition,
    }));
}
