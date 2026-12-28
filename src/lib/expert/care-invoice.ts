import { CARE_BERRY, CARE_LOGO_URL } from "@/lib/expert/care-email";

export type CareInvoiceLine = {
  label: string;
  cents: number;
};

export type CareInvoicePdfInput = {
  invoiceNumber: string;
  issuedAt?: Date;
  expertName: string;
  expertHeadline?: string | null;
  expertEmail?: string | null;
  clientFirstName: string;
  clientLastName: string;
  clientEmail: string;
  clientAddressLine?: string | null;
  clientPostalCode?: string | null;
  clientCity?: string | null;
  followUpLabel?: string | null;
  lines: CareInvoiceLine[];
  logoPng?: Uint8Array | null;
  legalName?: string | null;
  siret?: string | null;
  legalAddress?: string | null;
  legalPhone?: string | null;
  legalEmail?: string | null;
  vatLiable?: boolean | null;
  taxIdKind?: "siret" | "siren" | null;
};

export function careVatNotice(vatLiable: boolean | null | undefined) {
  if (vatLiable === true) return "TVA 20 %.";
  return "TVA non applicable, article 293 B du CGI.";
}

export function formatCareSiret(raw: string | null | undefined) {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.length !== 14) return String(raw ?? "").trim();
  return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{5})/, "$1 $2 $3 $4");
}

export function careInvoiceEuros(cents: number) {
  return `${(cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}

export function careInvoiceLongDate(date: Date) {
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

export function careInvoiceClientName(input: Pick<CareInvoicePdfInput, "clientFirstName" | "clientLastName">) {
  return [input.clientFirstName, input.clientLastName].filter(Boolean).join(" ").trim() || "Client";
}

export function careInvoicePostalLines(input: Pick<CareInvoicePdfInput, "clientAddressLine" | "clientPostalCode" | "clientCity">) {
  return [input.clientAddressLine, [input.clientPostalCode, input.clientCity].filter(Boolean).join(" ")]
    .map((part) => part?.trim())
    .filter(Boolean);
}

export function careInvoiceVatBreakdown(totalCents: number, vatLiable: boolean | null | undefined) {
  if (vatLiable !== true || totalCents <= 0) {
    return { htCents: totalCents, vatCents: 0, ttcCents: totalCents };
  }
  const htCents = Math.round(totalCents / 1.2);
  return { htCents, vatCents: totalCents - htCents, ttcCents: totalCents };
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** HTML A4 aligné sur le PDF joint à l’e-mail client. */
export function buildCareInvoiceHtml(input: CareInvoicePdfInput): string {
  const issuedAt = input.issuedAt ?? new Date();
  const total = input.lines.reduce((sum, line) => sum + line.cents, 0);
  const vat = careInvoiceVatBreakdown(total, input.vatLiable);
  const fullName = careInvoiceClientName(input);
  const postal = careInvoicePostalLines(input);
  const issuerName = input.legalName?.trim() || input.expertName || "Praticien";
  const issuer = escapeHtml(issuerName);
  const taxDigits = String(input.siret ?? "").replace(/\D/g, "");
  const taxKind = input.taxIdKind === "siren" || taxDigits.length === 9 ? "siren" : "siret";
  const siret =
    taxKind === "siren" && taxDigits.length === 9
      ? taxDigits.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3")
      : formatCareSiret(input.siret);
  const taxLabel = taxKind === "siren" ? "SIREN" : "SIRET";
  const linesHtml = (input.lines.length ? input.lines : [{ label: "Aucune prestation", cents: 0 }])
    .map(
      (line) =>
        `<tr>
          <td style="padding:10px 12px;border-bottom:1px solid #EDEAE6;font-size:13px;">${escapeHtml(line.label)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #EDEAE6;font-size:13px;text-align:right;white-space:nowrap;">${escapeHtml(careInvoiceEuros(line.cents))}</td>
        </tr>`,
    )
    .join("");
  const vatRows =
    input.vatLiable === true
      ? `<tr>
          <td style="padding:8px 12px;font-size:12px;color:#5C615C;">Hors taxes</td>
          <td style="padding:8px 12px;font-size:12px;text-align:right;color:#5C615C;">${escapeHtml(careInvoiceEuros(vat.htCents))}</td>
        </tr>
        <tr>
          <td style="padding:8px 12px;font-size:12px;color:#5C615C;">TVA 20 %</td>
          <td style="padding:8px 12px;font-size:12px;text-align:right;color:#5C615C;">${escapeHtml(careInvoiceEuros(vat.vatCents))}</td>
        </tr>`
      : "";

  const expertBits = [
    input.legalName?.trim() && input.expertName ? `<div style="color:#5C615C;font-size:12px;margin-top:2px;">${escapeHtml(input.expertName)}</div>` : "",
    siret ? `<div style="font-size:12px;margin-top:4px;">${taxLabel} ${escapeHtml(siret)}</div>` : "",
    input.legalAddress?.trim() ? `<div style="font-size:12px;margin-top:4px;white-space:pre-line;">${escapeHtml(input.legalAddress.trim())}</div>` : "",
    input.legalPhone?.trim() ? `<div style="font-size:12px;margin-top:4px;">Tél. ${escapeHtml(input.legalPhone.trim())}</div>` : "",
    (input.legalEmail?.trim() || input.expertEmail?.trim())
      ? `<div style="font-size:12px;margin-top:4px;">${escapeHtml((input.legalEmail || input.expertEmail || "").trim())}</div>`
      : "",
    input.expertHeadline?.trim() ? `<div style="color:#5C615C;font-size:12px;margin-top:4px;">${escapeHtml(input.expertHeadline.trim())}</div>` : "",
  ].join("");

  const clientBits = [
    `<div style="font-weight:700;font-size:14px;">${escapeHtml(fullName)}</div>`,
    `<div style="font-size:12px;margin-top:4px;">${escapeHtml(input.clientEmail || "—")}</div>`,
    ...(postal.length ? postal : ["Adresse postale non renseignée"]).map(
      (line) => `<div style="font-size:12px;margin-top:3px;">${escapeHtml(line)}</div>`,
    ),
    input.followUpLabel?.trim()
      ? `<div style="color:#5C615C;font-size:12px;margin-top:6px;">${escapeHtml(input.followUpLabel.trim())}</div>`
      : "",
  ].join("");

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8"/>
<title>Facture ${escapeHtml(input.invoiceNumber)}</title>
</head>
<body style="margin:0;background:#F6F4F2;color:#04140C;font-family:Helvetica,Arial,sans-serif;">
  <div style="width:210mm;min-height:297mm;margin:0 auto;background:#F6F4F2;position:relative;box-sizing:border-box;">
    <div style="background:${CARE_BERRY};padding:18px 28px;display:flex;align-items:center;justify-content:space-between;">
      <div style="display:flex;align-items:center;gap:14px;">
        <img src="${CARE_LOGO_URL}" alt="" width="48" height="48" style="display:block;border-radius:10px;background:#fff;"/>
        <div>
          <div style="color:#fff;font-weight:700;font-size:20px;letter-spacing:0.04em;">BYOUND CARE</div>
          <div style="color:#fff;opacity:.92;font-size:13px;margin-top:2px;">${escapeHtml(input.expertName || issuerName)}</div>
        </div>
      </div>
      <div style="color:#fff;font-weight:700;font-size:16px;letter-spacing:0.08em;">FACTURE</div>
    </div>
    <div style="padding:28px 28px 56px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td valign="top" width="52%" style="padding-right:16px;">
            <div style="font-weight:700;font-size:12px;margin-bottom:8px;">Émetteur</div>
            <div style="font-size:14px;font-weight:700;">${issuer}</div>
            ${expertBits}
          </td>
          <td valign="top" width="48%">
            <div style="background:#fff;border-radius:12px;padding:14px 16px;">
              <div style="color:${CARE_BERRY};font-weight:700;font-size:12px;margin-bottom:8px;">Facturé à</div>
              ${clientBits}
            </div>
          </td>
        </tr>
      </table>
      <div style="display:flex;justify-content:space-between;margin-top:28px;color:#5C615C;font-size:12px;">
        <span>N° ${escapeHtml(input.invoiceNumber)}</span>
        <span>${escapeHtml(careInvoiceLongDate(issuedAt))}</span>
      </div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:14px;border-collapse:collapse;">
        <tr style="background:${CARE_BERRY};color:#fff;">
          <th align="left" style="padding:10px 12px;font-size:12px;border-radius:8px 0 0 8px;">Prestation</th>
          <th align="right" style="padding:10px 12px;font-size:12px;border-radius:0 8px 8px 0;">Montant</th>
        </tr>
        ${linesHtml}
        ${vatRows}
        <tr style="background:${CARE_BERRY};color:#fff;">
          <td style="padding:12px;font-weight:700;font-size:15px;border-radius:8px 0 0 8px;">Total</td>
          <td style="padding:12px;font-weight:700;font-size:15px;text-align:right;border-radius:0 8px 8px 0;">${escapeHtml(careInvoiceEuros(total))}</td>
        </tr>
      </table>
      <p style="margin:22px 0 0;font-size:11px;color:#5C615C;line-height:1.45;">
        Facture émise par ${issuer}. ${escapeHtml(careVatNotice(input.vatLiable))}
        ${input.vatLiable === true ? " Les montants indiqués sont TTC, TVA comprise." : ""}
        Prise de rendez-vous via Byound Care.
      </p>
    </div>
    <div style="position:absolute;left:0;right:0;bottom:0;height:10px;background:${CARE_BERRY};"></div>
  </div>
</body>
</html>`;
}
