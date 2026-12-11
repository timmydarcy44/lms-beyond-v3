const KEEP_UPPER = new Set([
  "HLM",
  "OPH",
  "ESH",
  "SEM",
  "DPE",
  "RGPD",
  "CCAS",
  "RH",
  "QVT",
  "RSE",
  "NAF",
  "SIRET",
  "OPCO",
  "IA",
  "AI",
  "LMS",
  "BYOUND",
]);

/** Titre en phrase : majuscule en tête seulement (sauf acronymes). */
export function sentenceCaseTitle(raw: string): string {
  const trimmed = raw.replace(/\s+/g, " ").trim();
  if (!trimmed) return "";
  const words = trimmed.split(" ");
  return words
    .map((word, index) => {
      const letters = word.replace(/[^A-Za-zÀ-ÿ]/g, "");
      const key = letters.toUpperCase();
      if (letters.length >= 2 && letters.length <= 5 && KEEP_UPPER.has(key)) {
        return word.replace(letters, letters.toUpperCase());
      }
      if (/^Byound$/i.test(letters)) return word.replace(letters, "Byound");
      if (/^Qualiopi$/i.test(letters)) return word.replace(letters, "Qualiopi");
      const lower = word.toLocaleLowerCase("fr-FR");
      if (index === 0) {
        const first = lower.charAt(0).toLocaleUpperCase("fr-FR");
        return `${first}${lower.slice(1)}`;
      }
      return lower;
    })
    .join(" ");
}

export function sentenceCaseLines(items: string[]): string[] {
  return items.map((item) => sentenceCaseTitle(item)).filter(Boolean);
}
