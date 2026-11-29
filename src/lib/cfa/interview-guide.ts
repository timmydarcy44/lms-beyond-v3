export const CFA_INTERVIEW_QUESTIONS = [
  {
    id: "parcours",
    title: "Parcours",
    prompt: "Quel est le parcours scolaire et professionnel du jeune ? Qu’est-ce qui l’a amené jusqu’ici ?",
  },
  {
    id: "motivation",
    title: "Motivation Byound",
    prompt: "Pourquoi Byound, et pourquoi ce cursus plutôt qu’un autre ?",
  },
  {
    id: "projet",
    title: "Projet professionnel",
    prompt: "Quel métier ou quelle mission vise-t-il dans 2 à 3 ans ?",
  },
  {
    id: "alternance",
    title: "Alternance",
    prompt: "Où en est-il côté entreprise ? Recherche, piste, contrat déjà signé ?",
  },
  {
    id: "posture",
    title: "Posture",
    prompt: "Comment se présente-t-il ? Écoute, clarté, énergie, maturité.",
  },
  {
    id: "contraintes",
    title: "Organisation",
    prompt: "Logement, mobilité, rythme, contraintes familiales ou financières à connaître.",
  },
  {
    id: "besoins",
    title: "Besoins",
    prompt: "Y a-t-il un aménagement, un point de vigilance, ou un besoin d’accompagnement ?",
  },
  {
    id: "synthese",
    title: "Synthèse",
    prompt: "Ce que vous retenez, les doutes, et la suite à donner.",
  },
] as const;

export type CfaInterviewVerdict = "favorable" | "reserve" | "defavorable" | "";

export type CfaInterviewGuide = {
  answers: Record<string, string>;
  verdict: CfaInterviewVerdict;
  updatedAt?: string | null;
};

export function emptyInterviewGuide(): CfaInterviewGuide {
  return { answers: {}, verdict: "", updatedAt: null };
}

export function readInterviewGuide(raw: unknown): CfaInterviewGuide {
  const source =
    raw && typeof raw === "object" && "interviewGuide" in (raw as object)
      ? (raw as { interviewGuide?: unknown }).interviewGuide
      : raw;
  if (!source || typeof source !== "object") return emptyInterviewGuide();
  const answersRaw = (source as { answers?: unknown }).answers;
  const answers: Record<string, string> = {};
  if (answersRaw && typeof answersRaw === "object") {
    for (const [key, value] of Object.entries(answersRaw as Record<string, unknown>)) {
      answers[key] = String(value ?? "");
    }
  }
  const verdictRaw = String((source as { verdict?: unknown }).verdict ?? "");
  const verdict: CfaInterviewVerdict =
    verdictRaw === "favorable" || verdictRaw === "reserve" || verdictRaw === "defavorable" ? verdictRaw : "";
  return {
    answers,
    verdict,
    updatedAt: String((source as { updatedAt?: unknown }).updatedAt ?? "") || null,
  };
}

export function interviewGuideProgress(guide: CfaInterviewGuide) {
  const filled = CFA_INTERVIEW_QUESTIONS.filter((item) => (guide.answers[item.id] ?? "").trim()).length;
  return { filled, total: CFA_INTERVIEW_QUESTIONS.length };
}
