/** Couleur de pastille dérivée du nom de thématique (pas de noms inventés). */
const SWATCHES = ["#6E4BFF", "#2F6BFF", "#1F9D6A", "#C45C26"] as const;

export function moduleThemeColor(domain: string): string {
  const value = domain.trim() || "module";
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash + value.charCodeAt(i) * (i + 1)) % 997;
  }
  return SWATCHES[hash % SWATCHES.length];
}
