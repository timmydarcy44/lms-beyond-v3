/** Questions Pulse — climat au travail. Aucune question santé, sommeil, traitements, vie privée ou démission. */

export const PULSE_FIXED_QUESTIONS = [
  {
    key: "mood",
    prompt: "Dans l’ensemble, comment s’est passée ta semaine ?",
    kind: "faces" as const,
    low: "Difficile",
    high: "Très bien",
    faces: [
      { value: 1, label: "Difficile", emoji: "😣" },
      { value: 2, label: "Bof", emoji: "🙁" },
      { value: 3, label: "Moyen", emoji: "😐" },
      { value: 4, label: "Bien", emoji: "🙂" },
      { value: 5, label: "Très bien", emoji: "😄" },
    ],
  },
  {
    key: "energy",
    prompt: "Comment est ton énergie au travail en ce moment ?",
    kind: "scale" as const,
    low: "À plat",
    high: "Pleine forme",
  },
  {
    key: "workload",
    prompt: "Ta charge de travail cette semaine était…",
    kind: "scale" as const,
    low: "Trop lourde",
    high: "Bien dosée",
  },
  {
    key: "support",
    prompt: "Peux-tu compter sur ton équipe quand tu en as besoin ?",
    kind: "scale" as const,
    low: "Pas du tout",
    high: "Tout à fait",
  },
  {
    key: "recognition",
    prompt: "As-tu le sentiment que ton travail est reconnu ?",
    kind: "scale" as const,
    low: "Pas du tout",
    high: "Tout à fait",
  },
] as const;

export const PULSE_ROTATING_QUESTIONS = [
  { key: "clarity", prompt: "Sais-tu clairement ce qu’on attend de toi ?" },
  { key: "autonomy", prompt: "As-tu assez de marge pour organiser ton travail ?" },
  { key: "meaning", prompt: "Ton travail a-t-il du sens pour toi ?" },
  { key: "manager", prompt: "Ton manager t’aide-t-il à avancer ?" },
  { key: "growth", prompt: "Vois-tu des perspectives d’évolution ici ?" },
  { key: "means", prompt: "As-tu les outils et les moyens pour bien faire ton travail ?" },
  { key: "balance", prompt: "Arrives-tu à déconnecter en dehors du travail ?" },
] as const;

export type PulseFixedKey = (typeof PULSE_FIXED_QUESTIONS)[number]["key"];
export type PulseRotatingKey = (typeof PULSE_ROTATING_QUESTIONS)[number]["key"];

export const PULSE_FORBIDDEN_TOPICS = [
  "santé",
  "sommeil",
  "traitement",
  "vie privée",
  "démission",
] as const;

/** Une question tournante par mois civil, dans l’ordre figé. Facultative. */
export function rotatingQuestionForMonth(year: number, monthIndex0: number) {
  const index = ((year * 12 + monthIndex0) % PULSE_ROTATING_QUESTIONS.length + PULSE_ROTATING_QUESTIONS.length) %
    PULSE_ROTATING_QUESTIONS.length;
  return PULSE_ROTATING_QUESTIONS[index];
}

export function isPulseScore(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 5;
}
