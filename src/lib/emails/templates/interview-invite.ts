import { edgeEmailBrand, edgeEmailButton, escapeEdgeEmailHtml } from "@/lib/emails/edge-email-shell";

function shell(title: string, body: string) {
  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8" /><title>${escapeEdgeEmailHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FFFFFF;">
    <tr><td style="padding:56px 28px 72px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;">
        <tr><td>
          ${edgeEmailBrand("light")}
          ${body}
          <p style="margin:48px 0 0;font-size:13px;line-height:1.5;color:#8A8F98;">Byound · byound.fr</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function facts(params: {
  dateLabel: string;
  time?: string | null;
  location?: string | null;
  participants?: string | null;
}) {
  const rows = [
    ["Date", params.dateLabel],
    params.time ? ["Heure", params.time] : null,
    params.location ? ["Lieu", params.location] : null,
    params.participants ? ["Participants", params.participants] : null,
  ].filter(Boolean) as Array<[string, string]>;
  return rows
    .map(
      ([label, value]) =>
        `<p style="margin:10px 0 0;font-size:16px;line-height:1.5;color:#111;"><strong>${escapeEdgeEmailHtml(label)} :</strong> ${escapeEdgeEmailHtml(value)}</p>`,
    )
    .join("");
}

export function getInterviewInviteEmployeeEmail(params: {
  firstName?: string | null;
  companyName: string;
  title: string;
  dateLabel: string;
  time?: string | null;
  location?: string | null;
  participants?: string | null;
  message?: string | null;
}): { subject: string; html: string } {
  const name = params.firstName?.trim();
  const message = params.message?.trim();
  return {
    subject: `Entretien planifié — ${params.title}`,
    html: shell(
      params.title,
      `<h1 style="margin:36px 0 0;font-size:36px;line-height:1.1;font-weight:800;letter-spacing:-1px;color:#111;">Un entretien est prévu</h1>
      <p style="margin:14px 0 0;font-size:16px;line-height:1.55;color:#5C6370;">${name ? `${escapeEdgeEmailHtml(name)}, ` : ""}${escapeEdgeEmailHtml(params.companyName)} a planifié « ${escapeEdgeEmailHtml(params.title)} ».</p>
      ${facts(params)}
      ${message ? `<p style="margin:22px 0 0;padding:16px;border-radius:16px;background:#F4F4F6;font-size:16px;line-height:1.55;color:#111;">${escapeEdgeEmailHtml(message)}</p>` : ""}`,
    ),
  };
}

export function getInterviewOpenedHrEmail(params: {
  firstName: string;
  notesHref: string;
}): { subject: string; html: string } {
  const firstName = params.firstName.trim() || "votre collaborateur";
  return {
    subject: `Votre entretien avec ${firstName} est ouvert`,
    html: shell(
      `Votre entretien avec ${firstName} est ouvert`,
      `<h1 style="margin:36px 0 0;font-size:36px;line-height:1.1;font-weight:800;letter-spacing:-1px;color:#111;">Votre entretien avec ${escapeEdgeEmailHtml(firstName)} est ouvert</h1>
      <p style="margin:14px 0 0;font-size:16px;line-height:1.55;color:#5C6370;">La prise de notes et la synthèse sont prêtes. Cliquez pour saisir ce que dit la RH, ce que dit le collaborateur, puis générer la synthèse.</p>
      ${edgeEmailButton("Ouvrir la prise de notes", params.notesHref)}`,
    ),
  };
}

export function getInterviewInviteHrEmail(params: {
  hrName?: string | null;
  employeeName: string;
  title: string;
  dateLabel: string;
  time?: string | null;
  location?: string | null;
  participants?: string | null;
  message?: string | null;
}): { subject: string; html: string } {
  const hr = params.hrName?.trim();
  return {
    subject: `Convocation envoyée — ${params.employeeName}`,
    html: shell(
      params.title,
      `<h1 style="margin:36px 0 0;font-size:36px;line-height:1.1;font-weight:800;letter-spacing:-1px;color:#111;">Entretien confirmé</h1>
      <p style="margin:14px 0 0;font-size:16px;line-height:1.55;color:#5C6370;">${hr ? `${escapeEdgeEmailHtml(hr)}, ` : ""}la convocation a été envoyée à ${escapeEdgeEmailHtml(params.employeeName)} pour « ${escapeEdgeEmailHtml(params.title)} ».</p>
      ${facts(params)}
      ${params.message?.trim() ? `<p style="margin:22px 0 0;font-size:15px;line-height:1.55;color:#5C6370;"><strong>Message au collaborateur :</strong> ${escapeEdgeEmailHtml(params.message.trim())}</p>` : ""}`,
    ),
  };
}
