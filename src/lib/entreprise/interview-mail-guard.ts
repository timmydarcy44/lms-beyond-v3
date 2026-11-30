import { looksLikeTestAccount } from "@/lib/control/test-account";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";

export function canSendInterviewEmail(email?: string | null, name?: string | null) {
  const value = String(email ?? "").trim().toLowerCase();
  if (!value.includes("@")) return false;
  if (isJadeDemoEmail(value)) return true;
  return looksLikeTestAccount({ email: value, name });
}
