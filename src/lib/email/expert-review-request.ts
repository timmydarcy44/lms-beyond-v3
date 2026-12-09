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
  const mission = params.missionLabel.trim() || "une formation Byound";
  const html = buildEdgeEmailShell({
    title: "Votre avis sur la formation",
    preheader: `${params.expertName} vous remercie pour votre collaboration.`,
    bodyHtml: `<p>Bonjour ${escapeEdgeEmailHtml(params.clientName)},</p>
      <p>${escapeEdgeEmailHtml(params.expertName)}, formateur Byound, vous invite à laisser un avis sur ${escapeEdgeEmailHtml(mission)}.</p>
      <p>Cela prend moins de deux minutes. L’avis n’est publié qu’après validation Byound.</p>`,
    cta: { label: "Laisser un avis", href },
  });
  const result = await sendEmail({
    to: params.to,
    subject: `Votre avis — ${params.expertName} · Byound`,
    html,
    from: EDGE_COCKPIT_FROM,
    skipBcc: true,
  });
  return result.success;
}
