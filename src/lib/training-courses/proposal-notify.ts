import { looksLikeTestAccount } from "@/lib/control/test-account";
import { sendEmail } from "@/lib/email/resend-client";

function staffTestInbox(): string | null {
  const configured = process.env.ONBOARDING_NOTIFY_EMAIL?.trim() || "timmydarcy44@gmail.com";
  if (
    looksLikeTestAccount({ email: configured }) ||
    configured.toLowerCase() === "timmydarcy44@gmail.com"
  ) {
    return configured;
  }
  return null;
}

/** Notifie Byound uniquement pour un compte de test, vers une adresse de test, sans BCC métier. */
export async function notifyByoundProposalEvent(input: {
  isTestOrg: boolean;
  organizationName: string;
  courseTitle: string;
  kind: "accepted" | "change_requested";
  message?: string | null;
}): Promise<void> {
  if (!input.isTestOrg) return;
  const to = staffTestInbox();
  if (!to) return;

  const subject =
    input.kind === "accepted"
      ? `[test] Proposition acceptée — ${input.organizationName}`
      : `[test] Demande de modification — ${input.organizationName}`;
  const extra = input.message?.trim()
    ? `<p style="white-space:pre-wrap">${input.message.replace(/</g, "&lt;")}</p>`
    : "";

  await sendEmail({
    to,
    skipBcc: true,
    subject,
    html: `<p>${input.kind === "accepted" ? "Acceptation" : "Demande de modification"} de la proposition « ${input.courseTitle} » pour ${input.organizationName}.</p>${extra}`,
    text: `${input.courseTitle} — ${input.organizationName}`,
    tags: { type: "surmesure-proposal", kind: input.kind },
  });
}
