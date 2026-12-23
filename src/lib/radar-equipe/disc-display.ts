export const DISC_AXES = [
  { key: "d" as const, letter: "D", label: "Décision", color: "#FF7A59" },
  { key: "i" as const, letter: "I", label: "Influence", color: "#7B5CFF" },
  { key: "s" as const, letter: "S", label: "Stabilité", color: "#22C38E" },
  { key: "c" as const, letter: "C", label: "Rigueur", color: "#3D7BFF" },
];

const ADJECTIVE: Record<string, string> = {
  D: "décidée",
  I: "influente",
  S: "stable",
  C: "rigoureuse",
};

const NOUN: Record<string, string> = {
  D: "Décision",
  I: "Influence",
  S: "Stabilité",
  C: "Rigueur",
};

export function discAdjective(letter: string): string {
  return ADJECTIVE[letter.toUpperCase()] ?? "équilibrée";
}

export function discNoun(letter: string): string {
  return NOUN[letter.toUpperCase()] ?? letter;
}

export function discMissingAdvice(letter: string | null): string | null {
  if (!letter) return null;
  const noun = discNoun(letter);
  return `Le profil ${noun} est peu représenté : attention au suivi et à la régularité.`;
}
