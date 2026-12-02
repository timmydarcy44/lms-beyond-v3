import { buildEdgeEmailShell, edgeEmailParagraph, escapeEdgeEmailHtml } from "@/lib/emails/edge-email-shell";

function fact(label: string, value: string) {
  return `<p style="margin:20px 0 0;font-size:15px;line-height:1.5;color:#111111;">
    <span style="display:block;font-size:13px;color:#8A8F98;margin-bottom:4px;">${escapeEdgeEmailHtml(label)}</span>
    <strong style="font-size:18px;letter-spacing:-0.02em;">${escapeEdgeEmailHtml(value)}</strong>
  </p>`;
}

export function getAgendaInviteEmail(params: {
  guestFirstName: string;
  hostName: string;
  title: string;
  whenLabel: string;
  locationLabel: string;
  message?: string | null;
  acceptUrl: string;
}): { subject: string; html: string } {
  const first = params.guestFirstName.trim() || "Bonjour";
  const note = params.message?.trim();
  return {
    subject: `${params.hostName} vous invite — ${params.title}`,
    html: buildEdgeEmailShell({
      title: `${params.hostName} vous invite`,
      preheader: `${params.title} · ${params.whenLabel}`,
      bodyHtml: [
        edgeEmailParagraph(`${first}, ${params.hostName} vous propose un rendez-vous.`),
        fact("Quand", params.whenLabel),
        fact("Où", params.locationLabel || "À préciser"),
        note
          ? `<p style="margin:22px 0 0;padding:16px;border-radius:16px;background:#F4F4F6;font-size:16px;line-height:1.55;color:#111;">${escapeEdgeEmailHtml(note)}</p>`
          : "",
        edgeEmailParagraph("Acceptez pour confirmer. Un fichier iCal est joint : il s’ajoute à Google Agenda ou à l’iPhone."),
      ].join(""),
      cta: { label: "Accepter l’invitation", href: params.acceptUrl },
      footerNote: "Si le créneau ne convient pas, ouvrez le lien et choisissez Décliner.",
    }),
  };
}

export function getAgendaInviteAcceptedEmail(params: {
  hostFirstName: string;
  guestName: string;
  title: string;
  whenLabel: string;
}): { subject: string; html: string } {
  const host = params.hostFirstName.trim() || "Bonjour";
  return {
    subject: `${params.guestName} a accepté — ${params.title}`,
    html: buildEdgeEmailShell({
      title: `${params.guestName} a accepté`,
      preheader: `${params.title} · ${params.whenLabel}`,
      bodyHtml: [
        edgeEmailParagraph(`${host}, ${params.guestName} a accepté votre invitation.`),
        fact("Rendez-vous", params.title),
        fact("Quand", params.whenLabel),
      ].join(""),
      footerNote: "Le rendez-vous reste dans l’agenda Byound.",
    }),
  };
}
