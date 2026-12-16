import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import { buildEdgeEmailShell, edgeEmailParagraph, escapeEdgeEmailHtml } from "@/lib/emails/edge-email-shell";

export function getCfaPositionnementInviteEmail(input: {
  firstName: string;
  title: string;
  url: string;
}): { subject: string; html: string } {
  const first = input.firstName.trim() || "bonjour";
  const html = buildEdgeEmailShell({
    title: "Test de positionnement",
    preheader: input.title,
    bodyHtml: `${edgeEmailParagraph(`Bonjour ${escapeEdgeEmailHtml(first)},`)}${edgeEmailParagraph(
      `Byound School vous envoie le test de positionnement « ${escapeEdgeEmailHtml(input.title)} ». Répondez aux questions sur votre niveau actuel : cela nous aide à adapter le parcours.`,
    )}`,
    cta: { label: "Passer le test", href: input.url },
  });
  return { subject: `Test de positionnement — ${input.title}`, html };
}

export function previewCfaPositionnementUrl(token = "apercu"): string {
  return `${BYOUND_PUBLIC_ORIGIN}/positionnement/${token}`;
}
