import { buildEdgeEmailShell, edgeEmailParagraph, escapeEdgeEmailHtml } from "@/lib/emails/edge-email-shell";

function fact(label: string, value: string) {
  if (!value.trim()) return "";
  return `<p style="margin:20px 0 0;font-size:15px;line-height:1.5;color:#111111;">
    <span style="display:block;font-size:13px;color:#8A8F98;margin-bottom:4px;">${escapeEdgeEmailHtml(label)}</span>
    <strong style="font-size:18px;letter-spacing:-0.02em;">${escapeEdgeEmailHtml(value)}</strong>
  </p>`;
}

export type AgendaScheduledKind = "programmed" | "reminder";

export function getAgendaScheduledEmail(params: {
  kind: AgendaScheduledKind;
  firstName: string;
  title: string;
  whenLabel: string;
  locationLabel: string;
  organizationName?: string;
  contactName?: string;
  participantsLabel?: string;
  visioUrl?: string;
}): { subject: string; html: string } {
  const first = params.firstName.trim() || "Bonjour";
  const reminder = params.kind === "reminder";
  const heading = reminder ? "Rappel — rendez-vous demain" : "Rendez-vous programmé";
  const intro = reminder
    ? `${first}, rappel : vous avez un rendez-vous demain.`
    : `${first}, un rendez-vous vient d’être programmé.`;
  return {
    subject: reminder ? `Rappel demain — ${params.title}` : `Rendez-vous programmé — ${params.title}`,
    html: buildEdgeEmailShell({
      title: heading,
      preheader: `${params.title} · ${params.whenLabel}`,
      bodyHtml: [
        edgeEmailParagraph(intro),
        fact("Rendez-vous", params.title),
        fact("Quand", params.whenLabel),
        fact("Où", params.locationLabel),
        fact("Organisation", params.organizationName ?? ""),
        fact("Contact", params.contactName ?? ""),
        fact("Avec", params.participantsLabel ?? ""),
        params.visioUrl
          ? `<p style="margin:20px 0 0;font-size:15px;line-height:1.5;"><a href="${escapeEdgeEmailHtml(params.visioUrl)}" style="color:#111111;font-weight:700;">Rejoindre la visio</a></p>`
          : "",
      ].join(""),
      cta: { label: "Ouvrir l’agenda", href: "https://www.byound.fr/super/agenda" },
      footerNote: reminder ? "Pensez à bloquer le créneau." : "Une relance partira la veille du rendez-vous.",
    }),
  };
}
