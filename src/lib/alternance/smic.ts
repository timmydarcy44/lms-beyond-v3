/** SMIC France hors Mayotte, 151,67 h. Source INSEE (tableau officiel). */

export type SmicSnapshot = {
  hourlyBrut: number;
  monthlyBrut: number;
  effectiveOn: string;
  joPublishedOn: string | null;
  source: "insee" | "fallback";
  fetchedAt: string;
};

/** Dernière valeur connue si l’INSEE est injoignable. */
export const SMIC_FALLBACK: SmicSnapshot = {
  hourlyBrut: 12.51,
  monthlyBrut: 1897.35,
  effectiveOn: "2026-12-01",
  joPublishedOn: "2026-11-26",
  source: "fallback",
  fetchedAt: "2026-12-03",
};

const INSEE_URL = "https://www.insee.fr/fr/statistiques/1375188";

function parseFrNumber(raw: string): number | null {
  const cleaned = raw.replace(/\u00a0/g, " ").replace(/&nbsp;/gi, " ").replace(/\s/g, "").replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function parseFrDate(raw: string): string | null {
  const m = raw.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function mainlandTableHtml(html: string): string {
  const title = html.indexOf("Smic) en France hors Mayotte");
  const from = title >= 0 ? title : html.indexOf("France hors Mayotte");
  if (from < 0) return html;
  const tableStart = html.indexOf("<table", from);
  if (tableStart < 0) return html.slice(from, from + 80_000);
  const tableEnd = html.indexOf("</table>", tableStart);
  return html.slice(tableStart, tableEnd > tableStart ? tableEnd + 8 : tableStart + 80_000);
}

function parisDateIso(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function parseInseeSmicHtml(html: string, today = new Date()): SmicSnapshot[] {
  const rows: SmicSnapshot[] = [];
  const table = mainlandTableHtml(html);
  const re =
    /<th[^>]*>\s*\d{4}\s*<\/th>\s*<td[^>]*>\s*([\d,&nbsp;\s.]+)\s*<\/td>\s*<td[^>]*>\s*([\d,&nbsp;\s.]+)\s*<\/td>\s*<td[^>]*>\s*(\d{2}\/\d{2}\/\d{4})\s*<\/td>\s*<td[^>]*>\s*(\d{2}\/\d{2}\/\d{4})\s*<\/td>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(table))) {
    const hourly = parseFrNumber(match[1]);
    const monthly = parseFrNumber(match[2]);
    const jo = parseFrDate(match[3]);
    const effective = parseFrDate(match[4]);
    if (!hourly || !monthly || !effective || hourly < 8 || hourly > 30 || monthly < 1000 || monthly > 4000) continue;
    rows.push({
      hourlyBrut: hourly,
      monthlyBrut: monthly,
      effectiveOn: effective,
      joPublishedOn: jo,
      source: "insee",
      fetchedAt: parisDateIso(today),
    });
  }
  return rows;
}

export function pickCurrentSmic(rows: SmicSnapshot[], today = new Date()): SmicSnapshot | null {
  const iso = parisDateIso(today);
  const inForce = rows.filter((row) => row.effectiveOn <= iso);
  if (!inForce.length) return null;
  return inForce.sort((a, b) => b.effectiveOn.localeCompare(a.effectiveOn))[0];
}

export async function fetchOfficialSmic(): Promise<SmicSnapshot> {
  try {
    const res = await fetch(INSEE_URL, {
      headers: { "User-Agent": "Byound/smic-simulator" },
      next: { revalidate: 86_400 },
    });
    if (!res.ok) return SMIC_FALLBACK;
    const html = await res.text();
    const current = pickCurrentSmic(parseInseeSmicHtml(html));
    return current ?? SMIC_FALLBACK;
  } catch {
    return SMIC_FALLBACK;
  }
}

export function formatSmicEffectiveDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}
