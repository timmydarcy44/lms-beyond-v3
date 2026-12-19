import { isPulseWindowOpen, pulseMondayOf } from "@/lib/pulse/week";

/** Entrée sidebar : Pulse activé pour l’org. Le check-in reste bloqué sans CSE. */
export function employeePulseNavVisible(input: { enabled: boolean }): boolean {
  return input.enabled === true;
}

export function employeePulseCardVisible(input: {
  enabled: boolean;
  cseConfirmed: boolean;
  hasAnswered: boolean;
  now?: Date;
}): boolean {
  if (!input.enabled || !input.cseConfirmed) return false;
  if (input.hasAnswered) return false;
  return isPulseWindowOpen(input.now);
}

export function enterprisePulseCardVisible(input: {
  enabled: boolean;
  cseConfirmed: boolean;
  seenThisWeek: boolean;
  previousWeekSuppressed: boolean;
  now?: Date;
}): boolean {
  if (!input.enabled || !input.cseConfirmed) return false;
  if (input.previousWeekSuppressed) return false;
  if (input.seenThisWeek) return false;
  void pulseMondayOf(input.now);
  return true;
}

export function employeeFormOpen(input: { enabled: boolean; cseConfirmed: boolean; hasAnswered: boolean; now?: Date }) {
  return employeePulseCardVisible(input);
}

export function launchAndCardsBlockedByCse(cseConfirmed: boolean) {
  return cseConfirmed !== true;
}

export const PARTICIPATION_COLUMNS = ["user_id", "org_id", "week"] as const;
export const RESPONSE_COLUMNS = [
  "id",
  "org_id",
  "team_id",
  "week",
  "q_mood",
  "q_energy",
  "q_workload",
  "q_support",
  "q_recognition",
  "q_rotating_key",
  "q_rotating_value",
] as const;

export function sharedIdentityColumns() {
  const a = new Set<string>(PARTICIPATION_COLUMNS);
  return RESPONSE_COLUMNS.filter((col) => a.has(col));
}
