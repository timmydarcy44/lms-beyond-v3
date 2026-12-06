/** Questions Pulse — climat au travail. Aucune question santé, sommeil, traitements, vie privée ou démission. */

export const PULSE_FIXED_QUESTIONS = [
  {
    key: "mood",
    prompt: "Dans l’ensemble, comment s’est passée votre semaine ?",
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
    prompt: "Comment est votre énergie au travail en ce moment ?",
    kind: "scale" as const,
    low: "À plat",
    high: "Pleine forme",
  },
  {
    key: "workload",
    prompt: "Votre charge de travail cette semaine était…",
    kind: "scale" as const,
    low: "Trop lourde",
    high: "Bien dosée",
  },
  {
    key: "support",
    prompt: "Pouvez-vous compter sur votre équipe quand vous en avez besoin ?",
    kind: "scale" as const,
    low: "Pas du tout",
    high: "Tout à fait",
  },
  {
    key: "recognition",
    prompt: "Avez-vous le sentiment que votre travail est reconnu ?",
    kind: "scale" as const,
    low: "Pas du tout",
    high: "Tout à fait",
  },
] as const;

export const PULSE_ROTATING_QUESTIONS = [
  { key: "clarity", prompt: "Savez-vous clairement ce qu’on attend de vous ?" },
  { key: "autonomy", prompt: "Avez-vous assez de marge pour organiser votre travail ?" },
  { key: "meaning", prompt: "Votre travail a-t-il du sens pour vous ?" },
  { key: "manager", prompt: "Votre manager vous aide-t-il à avancer ?" },
  { key: "growth", prompt: "Voyez-vous des perspectives d’évolution ici ?" },
  { key: "means", prompt: "Avez-vous les outils et les moyens pour bien faire votre travail ?" },
  { key: "balance", prompt: "Arrivez-vous à déconnecter en dehors du travail ?" },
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
