import { JEROME_PICOT_EMAIL, isJeromePicotEmail } from "@/lib/auth/jerome-picot";

export type StaffActionWave = "eve" | "day";

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function addCalendarDaysKey(key: string, days: number) {
  const [year, month, day] = key.split("-").map(Number);
  if (!year || !month || !day) return "";
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export function classifyStaffActionWave(dueDate: string, todayKey: string): StaffActionWave | null {
  const due = dueDate.slice(0, 10);
  if (!due || due.length !== 10) return null;
  if (due === todayKey) return "day";
  if (due === addCalendarDaysKey(todayKey, 1)) return "eve";
  return null;
}

export function canonicalStaffOwnerEmail(email: string | null | undefined) {
  const value = text(email).toLowerCase();
  if (!value) return "";
  if (isJeromePicotEmail(value)) return JEROME_PICOT_EMAIL.toLowerCase();
  return value;
}

export function staffOwnerMatches(sessionEmail: string | null | undefined, ownerEmail: string | null | undefined) {
  const session = canonicalStaffOwnerEmail(sessionEmail);
  const owner = canonicalStaffOwnerEmail(ownerEmail);
  return Boolean(session) && session === owner;
}
