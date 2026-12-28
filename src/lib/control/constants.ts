export const IMPERSONATION_COOKIE = "byound_impersonation";
/** Preview lecture seule de l’espace apprenant d’un client BtoC (session staff inchangée). */
export const LEARNER_PREVIEW_COOKIE = "byound_learner_preview";
export const LEARNER_PREVIEW_RETURN_COOKIE = "byound_learner_preview_return";
/** Staff Byound dans l’espace d’un praticien (session Auth inchangée). */
export const PRATICIEN_PREVIEW_COOKIE = "byound_praticien_preview";
export const PRATICIEN_PREVIEW_RETURN_COOKIE = "byound_praticien_preview_return";

export const REASON_CODES = [
  { code: "client_request", label: "Demande du client" },
  { code: "initial_setup", label: "Configuration initiale" },
  { code: "support", label: "Support" },
  { code: "demo", label: "Démo" },
] as const;

export type ReasonCode = (typeof REASON_CODES)[number]["code"];

export function reasonLabel(code: string | null | undefined) {
  return REASON_CODES.find((item) => item.code === code)?.label ?? "Support";
}
