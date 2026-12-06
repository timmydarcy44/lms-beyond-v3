import {
  buildEdgeEmailShell,
  edgeEmailParagraph,
  escapeEdgeEmailHtml,
} from "@/lib/emails/edge-email-shell";
type PulseMailFace = { label: string; href: string; emoji: string };
type PulseMailScale = {
  prompt: string;
  low: string;
  high: string;
  optional?: boolean;
  links: Array<{ value: number; href: string }>;
};

function checkinHtml(faces: PulseMailFace[], scales: PulseMailScale[], formAction: string) {
  const faceRow = faces
    .map(
      (face) => `<td align="center" style="padding:0 8px 0 0;">
        <a href="${escapeEdgeEmailHtml(face.href)}" style="text-decoration:none;font-size:28px;line-height:1;">${face.emoji}</a>
        <div style="font-size:12px;color:#8A8F98;margin-top:4px;">${escapeEdgeEmailHtml(face.label)}</div>
      </td>`,
    )
    .join("");
  const scaleBlocks = scales
    .map((scale) => {
      const links = scale.links
        .map(
          (link) => `<td align="center" style="padding:0 6px 0 0;">
            <a href="${escapeEdgeEmailHtml(link.href)}"
               style="display:inline-block;width:36px;height:36px;line-height:36px;text-align:center;border-radius:8px;background:#111111;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;">${link.value}</a>
          </td>`,
        )
        .join("");
      return `<p style="margin:22px 0 8px;font-size:16px;line-height:1.45;color:#111111;font-weight:700;">${escapeEdgeEmailHtml(scale.prompt)}${scale.optional ? " (facultatif)" : ""}</p>
        <table role="presentation" cellspacing="0" cellpadding="0"><tr>${links}</tr></table>
        <p style="margin:6px 0 0;font-size:13px;color:#8A8F98;">${escapeEdgeEmailHtml(scale.low)} → ${escapeEdgeEmailHtml(scale.high)}</p>`;
    })
    .join("");
  const radios = (["mood", "energy", "workload", "support", "recognition"] as const)
    .map((key) => {
      const label =
        key === "mood" ? "Semaine" : key === "energy" ? "Énergie" : key === "workload" ? "Charge" : key === "support" ? "Équipe" : "Reconnu";
      const opts = [1, 2, 3, 4, 5]
        .map((n) => `<label style="margin-right:10px;font-size:14px;"><input type="radio" name="${key}" value="${n}" /> ${n}</label>`)
        .join("");
      return `<p style="margin:0 0 8px;font-size:14px;color:#111;"><strong style="display:inline-block;width:88px;">${label}</strong>${opts}</p>`;
    })
    .join("");
  return `
    ${edgeEmailParagraph("Vous pouvez répondre ici, dans cet e-mail. Un clic par question.")}
    <p style="margin:0 0 12px;font-size:14px;color:#8A8F98;">Anonyme : votre entreprise ne voit qu’une moyenne d’équipe, à partir de 5 réponses.</p>
    <table role="presentation" cellspacing="0" cellpadding="0"><tr>${faceRow}</tr></table>
    ${scaleBlocks}
    <p style="margin:28px 0 10px;font-size:14px;color:#8A8F98;">Ou envoyez les cinq notes d’un coup (certains webmails masquent ce formulaire) :</p>
    <form action="${escapeEdgeEmailHtml(formAction)}" method="GET">
      ${radios}
      <button type="submit" style="margin-top:8px;background:#111111;color:#FFFFFF;border:0;border-radius:8px;padding:12px 18px;font-weight:700;font-size:15px;">Enregistrer mes réponses</button>
    </form>
  `;
}

export function getPulseLaunchEmail(input: {
  firstName: string;
  href: string;
  faces: PulseMailFace[];
  scales: PulseMailScale[];
  formAction: string;
}): { subject: string; html: string } {
  const name = input.firstName.trim() || "Bonjour";
  return {
    subject: "Nouveau sur Byound : Pulse, votre point de la semaine en 30 secondes",
    html: buildEdgeEmailShell({
      title: "Pulse, 30 secondes par semaine",
      preheader: "Cinq questions, une fois par semaine. Vos réponses restent anonymes.",
      bodyHtml:
        edgeEmailParagraph(`${name},`) +
        edgeEmailParagraph(
          "Byound lance Pulse dans votre espace : chaque semaine, cinq questions rapides pour savoir comment vous allez au travail. Votre énergie, votre charge, le soutien de l’équipe, la reconnaissance.",
        ) +
        edgeEmailParagraph(
          "Cela sert à quelque chose : vous suivez votre propre évolution, et votre entreprise voit le climat général de l’équipe pour agir quand quelque chose coince.",
        ) +
        edgeEmailParagraph(
          "Vos réponses sont anonymes. Votre entreprise ne voit jamais vos notes, ni votre nom. Elle voit seulement une moyenne d’équipe, calculée sur au moins cinq personnes. Votre historique personnel n’est visible que par vous.",
        ) +
        edgeEmailParagraph(
          "Si un jour cela ne va pas, Pulse vous propose aussi de l’aide : parler à un professionnel extérieur, ou demander un échange à votre manager, si vous le souhaitez.",
        ) +
        checkinHtml(input.faces, input.scales, input.formAction),
      cta: { label: "Ouvrir Pulse", href: input.href },
      footerNote: "Répondre est facultatif. Vous pouvez désactiver les rappels à tout moment depuis votre espace.",
    }),
  };
}

export function getPulseRemindEmail(input: {
  firstName: string;
  faces: PulseMailFace[];
  scales: PulseMailScale[];
  formAction: string;
  spaceHref: string;
  unsubscribeHref: string;
}): { subject: string; html: string } {
  const name = input.firstName.trim() || "Bonjour";
  return {
    subject: "Comment s’est passée votre semaine ?",
    html: buildEdgeEmailShell({
      title: "Comment s’est passée votre semaine ?",
      preheader: "Votre check-in Pulse vous attend. 30 secondes, anonyme.",
      bodyHtml:
        edgeEmailParagraph(`${name}, dans l’ensemble, comment s’est passée votre semaine ?`) +
        checkinHtml(input.faces, input.scales, input.formAction) +
        `<p style="margin:28px 0 0;font-size:14px;"><a href="${escapeEdgeEmailHtml(input.unsubscribeHref)}" style="color:#8A8F98;text-decoration:underline;">Ne plus recevoir ce rappel</a></p>`,
      cta: { label: "Ouvrir Pulse dans mon espace", href: input.spaceHref },
      footerNote: "Anonyme : votre entreprise ne voit qu’une moyenne d’équipe.",
    }),
  };
}

export function getPulseDigestEmail(input: {
  weekLabel?: string;
  mood?: string;
  caption?: string;
  sentence?: string;
  participation?: string;
  dimensions?: Array<{ label: string; value: string; trend: string }>;
  watch?: string;
  href: string;
  insufficient?: boolean;
}): { subject: string; html: string; preview: string } {
  if (input.insufficient) {
    return {
      subject: `Pulse · le climat de vos équipes${input.weekLabel ? `, semaine du ${input.weekLabel}` : ""}`,
      preview: "Pas assez de réponses pour un résultat anonyme.",
      html: buildEdgeEmailShell({
        title: "Pas assez de réponses",
        preheader: "Pas assez de réponses pour un résultat anonyme.",
        bodyHtml: edgeEmailParagraph(
          "Il n’y a pas eu assez de réponses la semaine dernière pour afficher un résultat anonyme (minimum 5).",
        ),
        cta: { label: "Voir le détail dans votre espace", href: input.href },
        footerNote: "Ces résultats sont des moyennes anonymes. Aucune réponse individuelle n’est accessible.",
      }),
    };
  }
  const rows = (input.dimensions ?? [])
    .map(
      (row) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #ECECEC;font-size:15px;color:#111;">${escapeEdgeEmailHtml(row.label)}</td>
        <td style="padding:8px 0;border-bottom:1px solid #ECECEC;font-size:15px;color:#111;font-weight:700;" align="right">${escapeEdgeEmailHtml(row.value)} · ${escapeEdgeEmailHtml(row.trend)}</td>
      </tr>`,
    )
    .join("");
  return {
    subject: `Pulse · le climat de vos équipes${input.weekLabel ? `, semaine du ${input.weekLabel}` : ""}`,
    preview: `Température globale ${input.mood ?? "—"}/5 · participation ${input.participation ?? "—"}`,
    html: buildEdgeEmailShell({
      title: `Température ${input.mood ?? "—"}/5`,
      preheader: `Température globale ${input.mood ?? "—"}/5 · participation ${input.participation ?? "—"}`,
      bodyHtml:
        (input.weekLabel ? `<p style="margin:0 0 8px;font-size:13px;color:#8A8F98;">Semaine du ${escapeEdgeEmailHtml(input.weekLabel)}</p>` : "") +
        edgeEmailParagraph(`${input.caption ?? ""}. ${input.sentence ?? ""}`.trim()) +
        (input.participation ? edgeEmailParagraph(`Participation ${input.participation}.`) : "") +
        (rows ? `<table role="presentation" width="100%" style="margin:8px 0 16px;">${rows}</table>` : "") +
        (input.watch ? edgeEmailParagraph(`À surveiller. ${input.watch}`) : ""),
      cta: { label: "Voir le détail dans votre espace", href: input.href },
      footerNote: "Ces résultats sont des moyennes anonymes, calculées uniquement sur des groupes d’au moins 5 réponses. Aucune réponse individuelle n’est accessible.",
    }),
  };
}
