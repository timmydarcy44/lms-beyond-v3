export const REPHRASE_STYLES = ["examples", "theme", "child", "custom", "simplify"] as const;
export type RephraseStyleId = (typeof REPHRASE_STYLES)[number];

export function isRephraseStyleId(value: unknown): value is RephraseStyleId {
  return typeof value === "string" && REPHRASE_STYLES.includes(value as RephraseStyleId);
}

export function styleNeedsLearnerPrompt(style: RephraseStyleId): boolean {
  return style === "theme" || style === "custom";
}

export function rephraseStyleInstruction(style: RephraseStyleId, learnerPrompt?: string): string {
  const extra = String(learnerPrompt ?? "").trim();
  if (style === "examples") {
    return "Réécris le texte en ajoutant des exemples concrets, des analogies parlantes et des cas d'usage pour illustrer chaque idée.";
  }
  if (style === "child") {
    return "Explique le texte comme si tu parlais à un enfant de 5 ans : phrases très courtes, mots du quotidien, aucune jargon. Garde le sens.";
  }
  if (style === "simplify") {
    return "Simplifie le texte au maximum sans perdre le sens : vocabulaire accessible, phrases courtes.";
  }
  if (style === "theme") {
    const universe = extra || "un univers choisi par l'apprenant";
    return `Réécris le texte en transposant toutes les idées dans l'univers « ${universe} ». Les exemples, métaphores et mises en situation doivent venir uniquement de cet univers. Reste fidèle aux notions du texte.`;
  }
  if (style === "custom") {
    return extra
      ? `Réécris le texte en suivant exactement ces consignes de l'apprenant : ${extra}`
      : "Réécris le texte pour améliorer sa clarté.";
  }
  return "Réécris ce texte pour améliorer sa clarté et sa compréhension.";
}

export function schemaStyleInstruction(style: RephraseStyleId | undefined, learnerPrompt?: string): string {
  if (!style) return "";
  if (style === "examples") {
    return "Chaque étape ou pôle doit porter un exemple concret tiré du texte, pas seulement un titre abstrait.";
  }
  if (style === "child") {
    return "Titres et descriptions comme pour un enfant de 5 ans : mots simples, phrases très courtes. Le schéma reste fidèle au texte.";
  }
  if (style === "theme") {
    const universe = String(learnerPrompt ?? "").trim() || "l'univers demandé";
    return `Ancre le schéma dans l'univers « ${universe} » : titres, descriptions et takeaways utilisent cet univers comme analogie, sans trahir le texte.`;
  }
  if (style === "custom") {
    const extra = String(learnerPrompt ?? "").trim();
    return extra ? `Consignes de l'apprenant pour le schéma : ${extra}` : "";
  }
  if (style === "simplify") {
    return "Libellés ultra-courts, une idée par case, aucun jargon.";
  }
  return "";
}
