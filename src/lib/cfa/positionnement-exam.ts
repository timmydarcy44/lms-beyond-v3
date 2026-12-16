import type { AssessmentQuestion } from "@/lib/formation-assessments/types";

export type PositionnementTitre = "ntc" | "mem" | "rem" | "rdc" | "rpms" | "sama";

export type PositionnementSeuil = {
  niveau: "a_renforcer" | "en_cours" | "acquis";
  label: string;
  min: number;
  max: number;
};

export type PositionnementExamOption = { id: string; texte: string };

export type PositionnementExamQuestion = {
  id: string;
  enonce: string;
  options: PositionnementExamOption[];
  bonne_reponse: string;
};

export type PositionnementExamPartie = {
  id: string;
  titre: string;
  bloc: string;
  questions: PositionnementExamQuestion[];
};

export type PositionnementExam = {
  titre: string;
  bareme: { point_par_bonne_reponse: number; total: number };
  seuils_par_partie: Array<{ niveau: PositionnementSeuil["niveau"]; min: number; max: number }>;
  parties: PositionnementExamPartie[];
};

export const POSITIONNEMENT_SEUILS: PositionnementSeuil[] = [
  { niveau: "a_renforcer", label: "À renforcer", min: 0, max: 3 },
  { niveau: "en_cours", label: "En cours d’acquisition", min: 4, max: 6 },
  { niveau: "acquis", label: "Acquis", min: 7, max: 10 },
];

export const POSITIONNEMENT_TOTAL = 40;

export function q(
  id: string,
  enonce: string,
  a: string,
  b: string,
  c: string,
  d: string,
  bonne: "A" | "B" | "C" | "D",
): PositionnementExamQuestion {
  return {
    id,
    enonce,
    options: [
      { id: "A", texte: a },
      { id: "B", texte: b },
      { id: "C", texte: c },
      { id: "D", texte: d },
    ],
    bonne_reponse: bonne,
  };
}

export function examToQuestions(exam: PositionnementExam): AssessmentQuestion[] {
  const questions: AssessmentQuestion[] = [
    {
      id: "intro",
      type: "section",
      prompt: exam.titre,
      sectionLabel: "40 questions · 1 point par bonne réponse · 4 parties. Répondez le plus juste possible.",
    },
  ];
  for (const part of exam.parties) {
    questions.push({
      id: `sec-${part.id}`,
      type: "section",
      prompt: part.titre,
      sectionLabel: part.bloc,
    });
    for (const item of part.questions) {
      const correct = item.options.find((option) => option.id === item.bonne_reponse)?.texte ?? "";
      questions.push({
        id: item.id,
        type: "single",
        prompt: item.enonce,
        options: item.options.map((option) => option.texte),
        correct,
        partId: part.id,
        sectionLabel: part.titre,
        required: true,
      });
    }
  }
  return questions;
}

export function stripCorrectAnswers(questions: AssessmentQuestion[]): AssessmentQuestion[] {
  return questions.map((question) => {
    if (question.correct == null) return question;
    const { correct: _correct, ...rest } = question;
    return rest;
  });
}

export function isOfficialPositionnement(questions: AssessmentQuestion[]): boolean {
  const asked = questions.filter((question) => question.type === "single");
  return (
    asked.length === POSITIONNEMENT_TOTAL &&
    asked.every((question) => Boolean(question.correct) && (question.options?.length ?? 0) >= 2)
  );
}

export function niveauPartie(score: number): PositionnementSeuil {
  return (
    POSITIONNEMENT_SEUILS.find((seuil) => score >= seuil.min && score <= seuil.max) ??
    POSITIONNEMENT_SEUILS[0]!
  );
}

export type PositionnementPartScore = {
  partId: string;
  titre: string;
  score: number;
  max: number;
  niveau: PositionnementSeuil["niveau"];
  label: string;
};

export function scorePositionnement(
  questions: AssessmentQuestion[],
  answers: Record<string, unknown>,
): { total: number; max: number; parts: PositionnementPartScore[] } {
  const asked = questions.filter((question) => question.type === "single");
  const byPart = new Map<string, { titre: string; score: number; max: number }>();
  let total = 0;
  for (const question of asked) {
    const partId = question.partId || "P";
    const current = byPart.get(partId) ?? {
      titre: question.sectionLabel || partId,
      score: 0,
      max: 0,
    };
    current.max += 1;
    if (question.correct && String(answers[question.id] ?? "") === question.correct) {
      current.score += 1;
      total += 1;
    }
    byPart.set(partId, current);
  }
  const parts = [...byPart.entries()].map(([partId, row]) => {
    const seuil = niveauPartie(row.score);
    return {
      partId,
      titre: row.titre,
      score: row.score,
      max: row.max,
      niveau: seuil.niveau,
      label: seuil.label,
    };
  });
  return { total, max: asked.length, parts };
}

