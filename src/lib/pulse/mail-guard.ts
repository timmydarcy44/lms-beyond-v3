import { looksLikeTestAccount } from "@/lib/control/test-account";

export function canSendPulseMail(input: { email?: string | null; isTestUser?: boolean; orgIsTest?: boolean }) {
  if (!looksLikeTestAccount({ email: input.email })) return false;
  return input.orgIsTest === true || input.isTestUser === true;
}
