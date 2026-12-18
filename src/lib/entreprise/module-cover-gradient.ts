import { moduleThemeColor } from "@/lib/entreprise/module-theme-color";

function hashId(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function darkenHex(hex: string, amount = 0.45): string {
  const raw = hex.replace("#", "");
  if (raw.length !== 6) return hex;
  const n = Number.parseInt(raw, 16);
  const r = Math.round(((n >> 16) & 255) * (1 - amount));
  const g = Math.round(((n >> 8) & 255) * (1 - amount));
  const b = Math.round((n & 255) * (1 - amount));
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

export function moduleCoverStyle(id: string, domain: string): { background: string } {
  const color = moduleThemeColor(domain);
  const dark = darkenHex(color, 0.45);
  const h = hashId(id);
  const x1 = 8 + (h % 55);
  const y1 = 4 + ((h >> 6) % 40);
  const x2 = 40 + ((h >> 12) % 50);
  const y2 = 35 + ((h >> 18) % 50);
  return {
    background: `linear-gradient(135deg, ${color}, ${dark}), radial-gradient(circle at ${x1}% ${y1}%, rgba(255,255,255,.25), transparent 42%), radial-gradient(circle at ${x2}% ${y2}%, rgba(255,255,255,.25), transparent 46%)`,
  };
}
