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
Tu dois REPRENDRE L’INTÉGRALITÉ du contenu fourni : présents, objectifs, besoins, notes, brouillon et prochaine action (titre, date, heure).
Ne résume pas au point de perdre une information. Ne remplace pas un champ rempli par « Non précisé ».

Rendez-vous : ${input.title || "Sans titre"}
Quand : ${input.whenLabel || "—"}
Où : ${input.locationLabel?.trim() || "—"}
Organisation : ${input.organizationName?.trim() || "—"}
Contact : ${input.contactName?.trim() || "—"}
Présents : ${input.presentLabel?.trim() || "—"}
Objectifs : ${input.objective?.trim() || "—"}
Besoins exprimés : ${input.needs?.trim() || "—"}
Prochaine action (à placer dans l’agenda) : ${input.nextStep?.trim() || "—"}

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
Prochaine action
Trace complète
Dans « Prochaine action », recopie le titre, la date et l’heure s’ils existent.
Dans « Trace complète », recopie mot pour mot notes, objectifs, besoins et prochaine action.`;
}
