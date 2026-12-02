export function hasAgendaReportSource(notes: string, draft: string) {
  return Boolean(notes.trim() || draft.trim());
}

export function buildAgendaReportPrompt(input: {
  title: string;
  whenLabel: string;
  contactName?: string;
  organizationName?: string;
  notes: string;
  draft: string;
}) {
  return `Tu rédiges le compte rendu d’un rendez-vous commercial / pédagogique Byound.
Registre professionnel, vouvoiement. N’invente aucun chiffre, aucun engagement, aucun nom absent des notes.
Si une information manque, ne la complète pas.

Rendez-vous : ${input.title || "Sans titre"}
Quand : ${input.whenLabel || "—"}
Organisation : ${input.organizationName?.trim() || "—"}
Contact : ${input.contactName?.trim() || "—"}

Notes brutes :
${input.notes.trim() || "—"}

Brouillon déjà saisi dans l’espace CR :
${input.draft.trim() || "—"}

Rends un compte rendu clair, en français, avec ces titres exactement :
Contexte
Échanges
Décisions
Prochaines étapes
Utilise des phrases courtes. Si une section n’a rien dans les notes, écris « Non précisé ».`;
}
