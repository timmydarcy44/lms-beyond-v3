import { looksLikeTestAccount } from "@/lib/control/test-account";

/** Org / user test : uniquement des adresses test. Org réelle : uniquement des adresses réelles. */
export function canSendPulseMail(input: { email?: string | null; isTestUser?: boolean; orgIsTest?: boolean }) {
  const email = (input.email ?? "").trim();
  if (!email.includes("@")) return false;
  const testMail = looksLikeTestAccount({ email });
  const testContext = input.orgIsTest === true || input.isTestUser === true;
  if (testContext) return testMail;
  return !testMail;
}
