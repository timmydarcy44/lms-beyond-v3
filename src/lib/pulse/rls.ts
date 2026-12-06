/** Intent RLS Pulse — testé en unitaire. Les rôles entreprise et super admin n’ont pas de policy SELECT. */

export const PULSE_TABLES_WITHOUT_AUTH_SELECT = ["pulse_responses", "pulse_inbox", "pulse_email_log"] as const;

export const PULSE_HISTORY_ALLOWED_ROLES = ["self"] as const;

export const PULSE_HISTORY_DENIED_ROLES = ["entreprise", "admin_hr", "rh", "super_admin", "byound_admin"] as const;

export function pulseHistoryReadableBy(role: string, isOwner: boolean) {
  if (PULSE_HISTORY_DENIED_ROLES.includes(role as (typeof PULSE_HISTORY_DENIED_ROLES)[number])) return false;
  return isOwner;
}

export function pulseResponsesReadableByAuthenticated() {
  return false;
}
