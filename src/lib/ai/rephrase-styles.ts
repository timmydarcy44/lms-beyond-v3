export const REPHRASE_STYLES = [
  "examples",
  "custom",
  "scientific",
  "child",
  "scenario",
  "structured",
  "theme",
  "simplify",
] as const;
export type RephraseStyleId = (typeof REPHRASE_STYLES)[number];

export function isRephraseStyleId(value: unknown): value is RephraseStyleId {
  return typeof value === "string" && REPHRASE_STYLES.includes(value as RephraseStyleId);
}

export function styleNeedsLearnerPrompt(style: RephraseStyleId): boolean {
  return style === "custom" || style === "theme";
}

export function rephraseStyleInstruction(style: RephraseStyleId, learnerPrompt?: string): string {
  const extra = String(learnerPrompt ?? "").trim();
  if (style === "examples") {
    return "Réécris le texte en ajoutant des exemples concrets, des analogies parlantes et des cas d'usage pour illustrer chaque idée.";
  }
  if (style === "scientific") {
    return "Réécris le texte avec un angle scientifique : mécanismes, raisonnements, exemples issus de la recherche ou de données de terrain. N'invente aucun chiffre, date ou statistique. Si le texte n'en contient pas, explique le principe sans quantifier.";
  }
  if (style === "child") {
    return "Explique le texte comme si tu parlais à un enfant de 5 ans : phrases très courtes, mots du quotidien, aucun jargon. Garde le sens.";
  }
  if (style === "scenario") {
    return "Réécris le texte sous forme de mise en situation concrète, avec un scénario simple pour rendre les idées plus vivantes.";
  }
  if (style === "structured") {
    return "Réécris le texte en cinq points maximum, clairs et mémorisables, avec des titres courts.";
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
  if (style === "scientific") {
    return "Libellés précis, causals. Pas de chiffres inventés. Chaque case explique un mécanisme.";
  }
  if (style === "child") {
    return "Titres et descriptions comme pour un enfant de 5 ans : mots simples, phrases très courtes. Le schéma reste fidèle au texte.";
  }
  if (style === "scenario") {
    return "Le schéma raconte une situation : chaque étape est une action vécue.";
  }
  if (style === "structured") {
    return "Cinq cases maximum, une idée par case, titres de 3 à 5 mots.";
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
