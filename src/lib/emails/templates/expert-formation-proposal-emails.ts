import { sendEmail } from "@/lib/email/resend-client";
import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import { buildEdgeEmailShell, escapeEdgeEmailHtml } from "@/lib/emails/edge-email-shell";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";

function firstNameOf(name: string) {
  return name.trim().split(/\s+/)[0] || "";
}

export async function sendExpertProposalPendingEmail(params: {
  to: string;
  expertName: string;
  title: string;
  durationLabel?: string | null;
  formats: string[];
}) {
  if (!params.to.includes("@")) return false;
  const first = escapeEdgeEmailHtml(firstNameOf(params.expertName) || "Bonjour");
  const title = escapeEdgeEmailHtml(params.title);
  const meta = [params.durationLabel, params.formats.filter(Boolean).join(" · ")].filter(Boolean).join(" · ");
  const html = buildEdgeEmailShell({
    tone: "dark",
    title: "Proposition bien reçue",
    preheader: `« ${params.title} » est en cours de validation.`,
    bodyHtml: `<p style="margin:0 0 16px;">Bonjour ${first},</p>
      <p style="margin:0 0 16px;">Votre formation <strong style="color:#FFFFFF;">${title}</strong> est enregistrée. L’équipe Byound l’examine.</p>
      ${meta ? `<p style="margin:0;color:#B7A9D9;">${escapeEdgeEmailHtml(meta)}</p>` : ""}`,
    cta: { label: "Voir mes propositions", href: `${BYOUND_PUBLIC_ORIGIN}/dashboard/expert/formations/proposer` },
    footerNote: "Vous recevrez un e-mail dès qu’elle est validée.",
  });
  const result = await sendEmail({
    to: params.to,
    subject: `En cours de validation — ${params.title}`,
    html,
    from: EDGE_COCKPIT_FROM,
    skipBcc: true,
  });
  return result.success;
}

export async function sendExpertProposalApprovedEmail(params: {
  to: string;
  expertName: string;
  title: string;
  publicHref?: string | null;
  addedToCatalog?: boolean;
}) {
  if (!params.to.includes("@")) return false;
  const first = escapeEdgeEmailHtml(firstNameOf(params.expertName) || "Bonjour");
  const title = escapeEdgeEmailHtml(params.title);
  const html = buildEdgeEmailShell({
    tone: "dark",
    title: "Formation validée",
    preheader: `Félicitations — « ${params.title} » est validée.`,
    bodyHtml: `<p style="margin:0 0 16px;">Bonjour ${first},</p>
      <p style="margin:0 0 16px;">Félicitations. Votre formation <strong style="color:#FFFFFF;">${title}</strong> est validée par Byound.</p>
      <p style="margin:0;">${
        params.addedToCatalog
          ? "Elle est aussi proposée au catalogue entreprises Byound."
          : "Elle peut figurer sur votre fiche publique."
      }</p>`,
    cta: {
      label: params.publicHref ? "Voir la formation" : "Ouvrir mon espace",
      href: params.publicHref || `${BYOUND_PUBLIC_ORIGIN}/dashboard/expert/formations/proposer`,
    },
  });
  const result = await sendEmail({
    to: params.to,
    subject: `Félicitations — ${params.title} est validée`,
    html,
    from: EDGE_COCKPIT_FROM,
    skipBcc: true,
  });
  return result.success;
}
