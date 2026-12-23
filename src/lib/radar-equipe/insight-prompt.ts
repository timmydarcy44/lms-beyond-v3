import type { IdmcZone, StressSignal } from "@/lib/radar-equipe/constants";

export function buildRadarInsightPrompt(params: {
  idmcMoyen: number;
  idmcZone: IdmcZone;
  stressMoyen: number;
  stressSignal: StressSignal;
  discDominant: string;
  discManquant: string | null;
  gapsFrequents: string[];
  nbSignauxAttention: number;
  nbSignauxCritique: number;
}): string {
  return `Vous êtes l'assistant RH de Byound. Générez UNE phrase d'insight actionnable pour un manager, basée sur ces données ANONYMISÉES de son équipe.

Données :
- IDMC moyen : ${params.idmcMoyen}/100 (zone : ${params.idmcZone})
- Stress moyen : ${params.stressMoyen}/100 (${params.stressSignal})
- Profil DISC dominant : ${params.discDominant}
- Profil DISC sous-représenté : ${params.discManquant ?? "aucun signal"}
- Gaps collectifs fréquents : ${params.gapsFrequents.join(", ") || "aucun"}
- Signaux d'attention : ${params.nbSignauxAttention < 5 ? "moins de 5 (ne pas citer d'effectif)" : String(params.nbSignauxAttention)}
- Signaux critiques : ${params.nbSignauxCritique < 5 ? (params.nbSignauxCritique <= 0 ? "aucun" : "moins de 5 (ne pas citer d'effectif)") : String(params.nbSignauxCritique)}

Règles :
- Vouvoiement
- Jamais de nom ou d'identification individuelle
- Jamais d'effectif inférieur à 5 (écrire « moins de 5 » le cas échéant)
- Phrase courte, actionnable, en français
- Ton manager direct, pas consultant
- Répondez uniquement avec la phrase, sans guillemets ni markdown`;
}
