export function hasAgendaReportSource(...parts: Array<string | undefined>) {
  return parts.some((part) => Boolean(part?.trim()));
}

export function buildAgendaReportPrompt(input: {
  title: string;
  whenLabel: string;
  locationLabel?: string;
  contactName?: string;
  organizationName?: string;
  presentLabel?: string;
  objective?: string;
  needs?: string;
  nextStep?: string;
  notes: string;
  draft: string;
}) {
  return `Tu rédiges le compte rendu d’un rendez-vous commercial / pédagogique Byound.
Registre professionnel, vouvoiement. N’invente aucun chiffre, aucun engagement, aucun nom absent des notes.
Si une information manque, ne la complète pas. Appuie-toi en priorité sur les champs structurés (présents, objectifs, besoins, prochaine étape).

Rendez-vous : ${input.title || "Sans titre"}
Quand : ${input.whenLabel || "—"}
Où : ${input.locationLabel?.trim() || "—"}
Organisation : ${input.organizationName?.trim() || "—"}
Contact : ${input.contactName?.trim() || "—"}
Présents : ${input.presentLabel?.trim() || "—"}
Objectifs : ${input.objective?.trim() || "—"}
Besoins exprimés : ${input.needs?.trim() || "—"}
Prochaine étape : ${input.nextStep?.trim() || "—"}

Notes brutes :
${input.notes.trim() || "—"}

Brouillon déjà saisi dans l’espace CR :
${input.draft.trim() || "—"}

Rends un compte rendu clair, en français, avec ces titres exactement :
Présents
Contexte et objectifs
Besoins
Échanges
Décisions
Prochaine étape
Utilise des phrases courtes. Si une section n’a rien dans les notes, écris « Non précisé ».`;
}
