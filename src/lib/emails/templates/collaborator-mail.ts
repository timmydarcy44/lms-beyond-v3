import { edgeEmailBrand, edgeEmailButton, escapeEdgeEmailHtml } from "@/lib/emails/edge-email-shell";

function layout(params: {
  preheader: string;
  title: string;
  intro: string;
  extra?: string;
  cta?: { label: string; href: string };
  footnote?: string;
}): string {
  const cta = params.cta ? edgeEmailButton(params.cta.label, params.cta.href) : "";
  const extra = params.extra
    ? `<p style="margin:18px 0 0;max-width:440px;font-size:16px;line-height:1.55;color:#5C6370;">${params.extra}</p>`
    : "";
  const footnote = params.footnote
    ? `<p style="margin:32px 0 0;font-size:14px;line-height:1.5;color:#8A8F98;">${escapeEdgeEmailHtml(params.footnote)}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeEdgeEmailHtml(params.title)}</title>
</head>
<body style="margin:0;padding:0;background:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;">${escapeEdgeEmailHtml(params.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#FFFFFF;">
    <tr><td align="left" style="padding:56px 28px 72px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;">
        <tr><td>
          ${edgeEmailBrand("light")}
          <h1 style="margin:36px 0 0;font-size:40px;line-height:1.05;font-weight:800;letter-spacing:-1.4px;color:#111111;">${escapeEdgeEmailHtml(params.title)}</h1>
          <p style="margin:14px 0 0;max-width:440px;font-size:16px;line-height:1.55;color:#5C6370;">${params.intro}</p>
          ${extra}
          ${cta}
          ${footnote}
          <p style="margin:48px 0 0;font-size:13px;line-height:1.5;color:#8A8F98;">Byound · byound.fr</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function getCollaboratorInviteEmail(params: {
  firstName?: string;
  companyName: string;
  inviteLink: string;
}): { subject: string; html: string } {
  const name = params.firstName?.trim();
  const company = escapeEdgeEmailHtml(params.companyName);
  return {
    subject: `${params.companyName} vous invite sur Byound`,
    html: layout({
      preheader: `${params.companyName} vous ouvre votre espace collaborateur.`,
      title: name ? `Bonjour ${name}` : "Votre espace est prêt",
      intro: `${company} vous invite à rejoindre Byound. Créez votre mot de passe pour accéder à vos tests, vos formations et vos entretiens.`,
      cta: { label: "Créer mon accès", href: params.inviteLink },
      footnote: "Si vous n'attendiez pas cette invitation, vous pouvez ignorer cet email.",
    }),
  };
}

export function getCollaboratorTestEmail(params: {
  firstName?: string;
  testLabel: string;
  companyName?: string | null;
  /** true uniquement si le collaborateur a autorisé le partage de CE test. */
  sharedWithHr?: boolean;
}): { subject: string; html: string } {
  const name = params.firstName?.trim();
  const shared = Boolean(params.sharedWithHr);
  return {
    subject: `Bravo, votre ${params.testLabel} est terminé`,
    html: layout({
      preheader: shared
        ? `Votre ${params.testLabel} est enregistré.`
        : `Votre ${params.testLabel} est enregistré et n'a pas été transmis à votre RH.`,
      title: "Félicitations",
      intro: `${name ? `${escapeEdgeEmailHtml(name)}, votre` : "Votre"} ${escapeEdgeEmailHtml(params.testLabel)} est bien enregistré dans votre espace.`,
      extra: shared
        ? "Vous avez autorisé le partage : votre équipe RH peut maintenant en tenir compte."
        : "Ce résultat n'a pas été transmis à votre responsable RH. Il reste uniquement visible dans votre espace, sauf si vous changez d'avis plus tard.",
      cta: { label: "Ouvrir mon espace", href: "https://www.byound.fr/dashboard/salarie" },
    }),
  };
}

export function getCollaboratorSignatureEmail(params: {
  firstName?: string;
  title: string;
  companyName: string;
  signLink: string;
}): { subject: string; html: string } {
  const name = params.firstName?.trim();
  return {
    subject: `Signature demandée — ${params.title}`,
    html: layout({
      preheader: `${params.companyName} vous demande de signer la synthèse de votre entretien.`,
      title: "Votre signature",
      intro: `${name ? `${escapeEdgeEmailHtml(name)}, ` : ""}${escapeEdgeEmailHtml(params.companyName)} vous demande de signer la synthèse « ${escapeEdgeEmailHtml(params.title)} ».`,
      extra: "Ouvrez le lien, demandez un code à 6 chiffres par e-mail, puis signez. Cette confirmation atteste que vous avez pris connaissance de la synthèse.",
      cta: { label: "Lire et signer", href: params.signLink },
    }),
  };
}
