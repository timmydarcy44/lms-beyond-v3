import type { TrainingProgramSection } from "@/lib/training-courses/cms-types";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";
import { splitPrerequisites } from "@/lib/training-courses/surmesure-ui";

export type QualiopiCriterionId =
  | "objectives"
  | "prerequisites"
  | "audience"
  | "program"
  | "handicap"
  | "evaluation"
  | "trainer";

export type QualiopiCriterion = {
  id: QualiopiCriterionId;
  label: string;
  done: boolean;
  completeTab: "overview" | "programme" | "tarif";
  completeField: string;
};

export function qualiopiCriteria(
  course: SurMesureCourse,
  structure: TrainingProgramSection[],
): QualiopiCriterion[] {
  const chapters = structure.reduce((n, s) => n + s.chapters.length, 0);
  const evalText = [
    course.proposal_eval_before,
    course.proposal_eval_during,
    course.proposal_eval_after,
  ]
    .map((v) => String(v ?? "").trim())
    .some(Boolean);

  return [
    {
      id: "objectives",
      label: "Objectifs pédagogiques",
      done: (course.objectives ?? []).some((s) => s.trim()),
      completeTab: "overview",
      completeField: "objectives",
    },
    {
      id: "prerequisites",
      label: "Prérequis",
      done: splitPrerequisites(course.prerequisites).some(Boolean),
      completeTab: "overview",
      completeField: "prerequisites",
    },
    {
      id: "audience",
      label: "Public visé",
      done: (course.audience ?? []).some((s) => s.trim()),
      completeTab: "overview",
      completeField: "audience",
    },
    {
      id: "program",
      label: "Programme détaillé",
      done: chapters > 0,
      completeTab: "programme",
      completeField: "program",
    },
    {
      id: "handicap",
      label: "Accessibilité handicap",
      done: Boolean(course.handicap_referent?.trim()),
      completeTab: "overview",
      completeField: "handicap",
    },
    {
      id: "evaluation",
      label: "Modalités d'évaluation",
      done: evalText,
      completeTab: "overview",
      completeField: "evaluation",
    },
    {
      id: "trainer",
      label: "Formateur assigné",
      done: Boolean(course.trainer_name?.trim()),
      completeTab: "overview",
      completeField: "trainer",
    },
  ];
}
