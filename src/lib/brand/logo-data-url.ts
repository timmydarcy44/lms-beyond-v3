import { readFileSync } from "node:fs";
import { join } from "node:path";

export type ByoundLogoVariant = "blanc" | "noir";

/** Logo PNG officiel, embarqué en data-URI pour les PDF HTML. */
export function byoundLogoDataUrl(variant: ByoundLogoVariant = "blanc"): string | null {
  const file = variant === "noir" ? "logo-byound-noir.png" : "logo-byound-blanc.png";
  const roots = [
    join(process.cwd(), "public", "brand"),
    join(process.cwd(), "src", "lib", "brand"),
  ];
  for (const root of roots) {
    try {
      const buf = readFileSync(join(root, file));
      if (buf.length) return `data:image/png;base64,${buf.toString("base64")}`;
    } catch {
      /* suivant */
    }
  }
  return null;
}

export function byoundLogoImgHtml(opts?: {
  variant?: ByoundLogoVariant;
  heightPx?: number;
  alt?: string;
}): string {
  const src = byoundLogoDataUrl(opts?.variant ?? "blanc");
  const h = opts?.heightPx ?? 40;
  const alt = opts?.alt ?? "Byound";
  if (!src) {
    return `<span style="font-size:15pt;font-weight:800;letter-spacing:-.4px;color:#fff">Byound</span>`;
  }
  return `<img src="${src}" alt="${alt}" style="height:${h}px;width:auto;display:block;border:0" />`;
}
