export const PREFERRED_DATE_LABEL = "Date souhaitée (indicative)";

/** Visible RH + Super : pas d’alerte apprenant avant cadrage signé. */
export const COLLABORATORS_SILENT_NOTICE =
  "Aucun e-mail n’est envoyé aux collaborateurs à ce stade. Ils ne seront avertis qu’une fois le formateur, la date, le lieu et la convention signés.";

export type RequestCollaborator = {
  name: string;
  email: string | null;
  jobTitle?: string | null;
};

export function parseNotedParticipants(text: string | null | undefined): RequestCollaborator[] {
  const lines = String(text ?? "").split("\n");
  const out: RequestCollaborator[] = [];
  let inBlock = false;
  for (const line of lines) {
    if (/^Participants \(\d+\)\s*:/.test(line.trim())) {
      inBlock = true;
      continue;
    }
    if (!inBlock) continue;
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/^- (.+?)(?:\s*<([^>]+)>)?\s*$/);
    if (!match) {
      inBlock = false;
      continue;
    }
    const emailFromBracket = match[2]?.trim().toLowerCase() ?? "";
    const label = match[1].trim();
    const email = emailFromBracket.includes("@")
      ? emailFromBracket
      : label.includes("@")
        ? label.toLowerCase()
        : null;
    const name = emailFromBracket ? label : email && label.toLowerCase() === email ? email : label;
    out.push({ name, email });
  }
  return out;
}

export function mergeRequestCollaborators(
  ...lists: RequestCollaborator[][]
): RequestCollaborator[] {
  const byKey = new Map<string, RequestCollaborator>();
  for (const list of lists) {
    for (const person of list) {
      const email = person.email?.trim().toLowerCase() || "";
      const key = email.includes("@") ? `mail:${email}` : `name:${person.name.trim().toLowerCase()}`;
      const previous = byKey.get(key);
      if (!previous) {
        byKey.set(key, {
          name: person.name,
          email: email.includes("@") ? email : person.email,
          jobTitle: person.jobTitle ?? null,
        });
        continue;
      }
      byKey.set(key, {
        name: previous.name.includes("@") && !person.name.includes("@") ? person.name : previous.name,
        email: previous.email || person.email,
        jobTitle: previous.jobTitle || person.jobTitle || null,
      });
    }
  }
  return [...byKey.values()];
}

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
