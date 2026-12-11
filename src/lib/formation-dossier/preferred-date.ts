export const PREFERRED_DATE_LABEL = "Date souhaitée (indicative)";

export function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function formatPreferredDateFr(iso: string) {
  const date = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export function preferredDateNote(iso: string) {
  return `${PREFERRED_DATE_LABEL} : ${iso} — à confirmer selon les formateurs Byound.`;
}

export function parsePreferredDateIso(text: string | null | undefined) {
  const match = String(text ?? "").match(/Date souhaitée \(indicative\)\s*:\s*(\d{4}-\d{2}-\d{2})/);
  return match?.[1] && isIsoDate(match[1]) ? match[1] : null;
}
