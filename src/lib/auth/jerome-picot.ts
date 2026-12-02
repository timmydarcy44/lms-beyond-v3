/** Compte commercial Jérôme Picot — e-mail canonique Byound (ex EDGE BS). */

export const JEROME_PICOT_EMAIL = "jerome.picot@byound.fr";

/** Copie cachée permanente des mails agenda / rappels d’équipe. */
export const JEROME_PICOT_BCC_EMAIL = "jerome.picot1978@gmail.com";

/** Ancienne adresse conservée en lecture seule pour la transition. */
export const JEROME_PICOT_LEGACY_EMAILS = ["jerome.picot@edgebs.fr"] as const;

export function jeromePicotHiddenBcc(to: string | string[]): string | undefined {
  const targets = (Array.isArray(to) ? to : [to]).map((email) => email.trim().toLowerCase());
  if (targets.includes(JEROME_PICOT_BCC_EMAIL.toLowerCase())) return undefined;
  return JEROME_PICOT_BCC_EMAIL;
}

const JEROME_EMAILS = new Set<string>([JEROME_PICOT_EMAIL, ...JEROME_PICOT_LEGACY_EMAILS]);

export function isJeromePicotEmail(email: string | null | undefined): boolean {
  const norm = email?.trim().toLowerCase() ?? "";
  return Boolean(norm) && JEROME_EMAILS.has(norm);
}
