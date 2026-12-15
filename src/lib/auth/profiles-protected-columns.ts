/** Colonnes que l’utilisateur ne doit jamais s’écrire (miroir du trigger SQL). */
export const PROFILES_PROTECTED_COLUMNS = [
  "role",
  "role_type",
  "school_id",
  "company_id",
  "entreprise_id",
  "organization_id",
  "access_care",
  "access_connect",
  "access_lms",
  "access_pro",
  "is_pedagogical_manager",
  "is_test",
] as const;

export function stripProtectedProfileFields(
  patch: Record<string, unknown>,
): Record<string, unknown> {
  const next = { ...patch };
  for (const key of PROFILES_PROTECTED_COLUMNS) {
    delete next[key];
  }
  return next;
}
