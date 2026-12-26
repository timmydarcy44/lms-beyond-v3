/** Espace praticien Byound Care (cabinet, CRM, facturation). */
export const PRATICIEN_BASE = "/dashboard/praticien";

export const praticienPaths = {
  home: PRATICIEN_BASE,
  profile: `${PRATICIEN_BASE}/profil`,
  agenda: `${PRATICIEN_BASE}/agenda`,
  disponibilites: `${PRATICIEN_BASE}/disponibilites`,
  rendezVous: `${PRATICIEN_BASE}/rendez-vous`,
  prestations: `${PRATICIEN_BASE}/prestations`,
  revenus: `${PRATICIEN_BASE}/revenus`,
  dossiers: `${PRATICIEN_BASE}/dossiers`,
  dossier: (id: string) => `${PRATICIEN_BASE}/dossiers/${id}`,
  tests: `${PRATICIEN_BASE}/tests`,
  facturation: `${PRATICIEN_BASE}/facturation`,
  settings: `${PRATICIEN_BASE}/parametres`,
  reclamation: `${PRATICIEN_BASE}/parametres/reclamation`,
  signalement: `${PRATICIEN_BASE}/parametres/signalement`,
} as const;
