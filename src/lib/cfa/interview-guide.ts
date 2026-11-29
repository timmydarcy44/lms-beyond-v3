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
  reservations: string[];
  rationale: string;
  source?: "ai" | "human" | null;
  updatedAt?: string | null;
};

export const VERDICT_LABELS: Record<Exclude<CfaInterviewVerdict, "">, string> = {
  favorable: "Favorable",
  reserve: "Des réserves",
  defavorable: "Non favorable",
};

export function emptyInterviewGuide(): CfaInterviewGuide {
  return { answers: {}, verdict: "", reservations: [], rationale: "", source: null, updatedAt: null };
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
  const reservationsRaw = (source as { reservations?: unknown }).reservations;
  const reservations = Array.isArray(reservationsRaw)
    ? reservationsRaw.map((item) => String(item ?? "").trim()).filter(Boolean)
    : [];
  const sourceKind = String((source as { source?: unknown }).source ?? "");
  return {
    answers,
    verdict,
    reservations,
    rationale: String((source as { rationale?: unknown }).rationale ?? "").trim(),
    source: sourceKind === "ai" || sourceKind === "human" ? sourceKind : null,
    updatedAt: String((source as { updatedAt?: unknown }).updatedAt ?? "") || null,
  };
}

export function interviewGuideComplete(guide: CfaInterviewGuide) {
  return CFA_INTERVIEW_QUESTIONS.every((item) => (guide.answers[item.id] ?? "").trim().length > 0);
}

export function parseInterviewAiVerdict(raw: unknown): Pick<CfaInterviewGuide, "verdict" | "reservations" | "rationale"> {
  const row = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const verdictRaw = String(row.verdict ?? "").trim().toLowerCase();
  const verdict: CfaInterviewVerdict =
    verdictRaw === "favorable" || verdictRaw === "favorables"
      ? "favorable"
      : verdictRaw === "defavorable" || verdictRaw === "défavorable" || verdictRaw === "non_favorable" || verdictRaw === "non favorable"
        ? "defavorable"
        : verdictRaw === "reserve" || verdictRaw === "réserve" || verdictRaw === "reserves" || verdictRaw === "réserves"
          ? "reserve"
          : "";
  const reservations = Array.isArray(row.reservations)
    ? row.reservations.map((item) => String(item ?? "").trim()).filter(Boolean).slice(0, 8)
    : [];
  return {
    verdict: verdict || "reserve",
    reservations: (verdict || "reserve") === "reserve" ? reservations : reservations.slice(0, 3),
    rationale: String(row.rationale ?? "").trim().slice(0, 1200),
  };
}

export function interviewGuideProgress(guide: CfaInterviewGuide) {
  const filled = CFA_INTERVIEW_QUESTIONS.filter((item) => (guide.answers[item.id] ?? "").trim()).length;
  return { filled, total: CFA_INTERVIEW_QUESTIONS.length };
}
