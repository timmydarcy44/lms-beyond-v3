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

const DOUBT_IN_NOTES =
  /mitig|doute|flou|vague|pas clair|peu clair|incohér|ne sait pas|pas convainc|manque de|inquiét|alerte|risque|fragile|instable|pose question|questionnable|réserv|peu motiv|pas motiv|aucun projet|projet absent|mensonge|hostil|refus d’|ne veut pas/i;

export const INTERVIEW_AVIS_SYSTEM =
  "Tu es un adjoint pédagogique Byound, CFA, public 16–25 ans. Tu es exigeant et prudent. Un entretien mitigé n’est jamais favorable. Tu préfères « des réserves » à un avis trop généreux. Tu t’appuies uniquement sur les notes staff. Un besoin d’aménagement n’est pas un motif de refus. Tu ne décides pas à la place du jury.";

export function buildInterviewAvisPrompt(input: {
  firstName: string;
  lastName: string;
  specializationLabel: string;
  notes: string;
}) {
  return `Candidat : ${input.firstName} ${input.lastName}
Cursus visé : ${input.specializationLabel}

Notes d’entretien (staff Byound) :
${input.notes}

Règles de verdict, dans cet ordre :
1. defavorable si les notes montrent un blocage net (aucune motivation, projet inexistant, posture incompatible, mensonge, refus du rythme d’alternance).
2. reserve dès qu’il y a un doute, un flou, une incohérence, un « mais », un point qui pose question — même un seul. Liste chaque réserve.
3. favorable UNIQUEMENT si les 8 notes sont clairement positives, sans doute, sans « mitigé », sans point de vigilance métier. C’est rare.

canBeFavorable doit être false dès qu’il existe une réserve ou un doute.
Réponds en JSON { "verdict": "favorable"|"reserve"|"defavorable", "canBeFavorable": boolean, "blocking": boolean, "reservations": ["..."], "rationale": "..." }.`;
}

export function parseInterviewAiVerdict(
  raw: unknown,
  notes = "",
): Pick<CfaInterviewGuide, "verdict" | "reservations" | "rationale"> {
  const row = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const verdictRaw = String(row.verdict ?? "").trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  let verdict: CfaInterviewVerdict =
    verdictRaw === "favorable" || verdictRaw === "favorables"
      ? "favorable"
      : verdictRaw.includes("defavorable") || verdictRaw.includes("non favorable") || verdictRaw.includes("non_favorable")
        ? "defavorable"
        : verdictRaw.includes("reserve")
          ? "reserve"
          : "";
  const reservations = [
    ...(Array.isArray(row.reservations) ? row.reservations : []),
    ...(Array.isArray(row.concerns) ? row.concerns : []),
  ]
    .map((item) => String(item ?? "").trim())
    .filter(Boolean)
    .slice(0, 8);
  const canBeFavorable = row.canBeFavorable === true;
  const blocking = row.blocking === true;
  const notesHaveDoubt = DOUBT_IN_NOTES.test(notes);

  if (blocking || verdict === "defavorable") {
    verdict = "defavorable";
  } else if (!canBeFavorable || reservations.length > 0 || notesHaveDoubt || verdict !== "favorable") {
    verdict = verdict === "defavorable" ? "defavorable" : "reserve";
    if (!reservations.length && notesHaveDoubt) {
      reservations.push("Les notes d’entretien sont mitigées ou posent question.");
    }
  } else {
    verdict = "favorable";
  }

  return {
    verdict: verdict || "reserve",
    reservations: verdict === "favorable" ? [] : reservations,
    rationale: String(row.rationale ?? "").trim().slice(0, 1200),
  };
}

export function interviewGuideProgress(guide: CfaInterviewGuide) {
  const filled = CFA_INTERVIEW_QUESTIONS.filter((item) => (guide.answers[item.id] ?? "").trim()).length;
  return { filled, total: CFA_INTERVIEW_QUESTIONS.length };
}
