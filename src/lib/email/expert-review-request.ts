import { sendEmail } from "@/lib/email/resend-client";
import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import { buildEdgeEmailShell, escapeEdgeEmailHtml } from "@/lib/emails/edge-email-shell";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";

export async function sendExpertReviewRequest(params: {
  to: string;
  clientName: string;
  expertName: string;
  missionLabel: string;
  token: string;
}) {
  const href = `${BYOUND_PUBLIC_ORIGIN}/avis/${params.token}`;
  const mission = params.missionLabel.trim() || "cette formation";
  const html = buildEdgeEmailShell({
    tone: "dark",
    title: "2 minutes pour un avis",
    preheader: `Comment s’est passée ${mission} avec ${params.expertName} ?`,
    bodyHtml: `<p style="margin:0 0 16px;">Bonjour ${escapeEdgeEmailHtml(params.clientName)},</p>
      <p style="margin:0;">Notez ${escapeEdgeEmailHtml(params.expertName)} sur ${escapeEdgeEmailHtml(mission)}.</p>`,
    cta: { label: "Noter la formation", href },
    footerNote: "Byound relit chaque avis avant publication.",
  });
  const result = await sendEmail({
    to: params.to,
    subject: `Votre avis — ${params.expertName}`,
    html,
    from: EDGE_COCKPIT_FROM,
    skipBcc: true,
  });
  return result.success;
}
