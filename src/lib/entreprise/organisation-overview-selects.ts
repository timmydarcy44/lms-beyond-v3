/** `formation_only` n’existe pas partout : ne jamais retomber sur un select sans logo. */
export const ORGANISATION_OVERVIEW_SELECTS = [
  "id, name, logo_url, formation_only, saas_access, edge_offer, created_at, trial_ends_at",
  "id, name, logo_url, saas_access, edge_offer, created_at, trial_ends_at",
  "id, name, logo_url, saas_access, created_at, trial_ends_at",
  "id, name, logo_url, created_at, trial_ends_at",
  "id, name, logo_url, created_at",
  "id, name, logo_url",
  "id, name, created_at",
] as const;
