import { jsPDF } from "jspdf";
import { CARE_BERRY_RGB, CARE_LOGO_URL } from "@/lib/expert/care-email";
import {
  careInvoiceClientName,
  careInvoiceEuros,
  careInvoiceLongDate,
  careInvoicePostalLines,
  careInvoiceVatBreakdown,
  careVatNotice,
  formatCareSiret,
  type CareInvoicePdfInput,
} from "@/lib/expert/care-invoice";

export type { CareInvoiceLine, CareInvoicePdfInput } from "@/lib/expert/care-invoice";
export { careVatNotice } from "@/lib/expert/care-invoice";

const RED: [number, number, number] = CARE_BERRY_RGB;
const INK: [number, number, number] = [4, 20, 12];
const MUTED: [number, number, number] = [90, 96, 92];
const CREAM: [number, number, number] = [246, 244, 242];
const ON_BERRY: [number, number, number] = [255, 255, 255];

export async function fetchCareLogoPng(): Promise<Uint8Array | null> {
  try {
    const res = await fetch(CARE_LOGO_URL);
    if (!res.ok) return null;
    return new Uint8Array(await res.arrayBuffer());
  } catch {
    return null;
  }
}

export function buildCareInvoicePdf(input: CareInvoicePdfInput): jsPDF {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 18;
  const right = pageW - margin;
  const issuedAt = input.issuedAt ?? new Date();
  const total = input.lines.reduce((sum, line) => sum + line.cents, 0);
  const vat = careInvoiceVatBreakdown(total, input.vatLiable);
  const fullName = careInvoiceClientName(input);
  const postal = careInvoicePostalLines(input);

  doc.setFillColor(...CREAM);
  doc.rect(0, 0, pageW, 297, "F");

  const issuerName = input.legalName?.trim() || input.expertName || "Praticien";
  const taxDigits = String(input.siret ?? "").replace(/\D/g, "");
  const taxKind = input.taxIdKind === "siren" || taxDigits.length === 9 ? "siren" : "siret";
  const taxLabel = taxKind === "siren" ? "SIREN" : "SIRET";
  const taxFormatted =
    taxKind === "siren" && taxDigits.length === 9
      ? taxDigits.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3")
      : formatCareSiret(input.siret);

  doc.setFillColor(...RED);
  doc.rect(0, 0, pageW, 36, "F");
  if (input.logoPng?.length) {
    try {
      const b64 = Buffer.from(input.logoPng).toString("base64");
      doc.addImage(`data:image/png;base64,${b64}`, "PNG", margin, 8, 20, 20);
    } catch {
      /* logo optionnel */
    }
  }
  const titleX = input.logoPng?.length ? margin + 24 : margin;
  doc.setTextColor(...ON_BERRY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("BYOUND CARE", titleX, 16);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(input.expertName || issuerName, titleX, 24, { maxWidth: 120 });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("FACTURE", right, 20, { align: "right" });

  doc.setTextColor(...INK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Émetteur", margin, 50);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(issuerName, margin, 56);
  let expertY = 61;
  if (input.legalName?.trim() && input.expertName) {
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(input.expertName, margin, expertY);
    expertY += 5;
    doc.setTextColor(...INK);
    doc.setFontSize(10);
  }
  if (input.siret?.trim()) {
    doc.setFontSize(9);
    doc.text(`${taxLabel} ${taxFormatted}`, margin, expertY);
    expertY += 5;
    doc.setFontSize(10);
  }
  if (input.legalAddress?.trim()) {
    doc.setFontSize(9);
    const addrLines = doc.splitTextToSize(input.legalAddress.trim(), 88) as string[];
    for (const line of addrLines.slice(0, 3)) {
      doc.text(line, margin, expertY);
      expertY += 4.5;
    }
    doc.setFontSize(10);
  }
  if (input.legalPhone?.trim()) {
    doc.setFontSize(9);
    doc.text(`Tél. ${input.legalPhone.trim()}`, margin, expertY);
    expertY += 5;
    doc.setFontSize(10);
  }
  const issuerEmail = input.legalEmail?.trim() || input.expertEmail?.trim();
  if (issuerEmail) {
    doc.setFontSize(9);
    doc.text(issuerEmail, margin, expertY);
    expertY += 5;
    doc.setFontSize(10);
  }
  if (input.expertHeadline?.trim()) {
    doc.setTextColor(...MUTED);
    doc.text(input.expertHeadline.trim(), margin, expertY, { maxWidth: 88 });
    expertY += 5;
    doc.setTextColor(...INK);
  }

  const clientX = 118;
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(clientX - 4, 44, pageW - clientX - margin + 4, 38, 3, 3, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...RED);
  doc.text("Facturé à", clientX, 50);
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  let clientY = 56;
  doc.text(fullName, clientX, clientY);
  clientY += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(input.clientEmail, clientX, clientY);
  clientY += 5;
  for (const line of postal.length ? postal : ["Adresse postale non renseignée"]) {
    doc.text(line, clientX, clientY, { maxWidth: pageW - clientX - margin });
    clientY += 4.5;
  }
  if (input.followUpLabel?.trim()) {
    doc.setTextColor(...MUTED);
    doc.text(input.followUpLabel.trim(), clientX, clientY, { maxWidth: pageW - clientX - margin });
    doc.setTextColor(...INK);
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  doc.text(`N° ${input.invoiceNumber}`, margin, 92);
  doc.text(careInvoiceLongDate(issuedAt), right, 92, { align: "right" });

  const tableTop = 102;
  doc.setFillColor(...RED);
  doc.roundedRect(margin, tableTop - 8, pageW - margin * 2, 10, 2, 2, "F");
  doc.setTextColor(...ON_BERRY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Prestation", margin + 3, tableTop - 1.5);
  doc.text("Montant", right - 3, tableTop - 1.5, { align: "right" });

  let y = tableTop + 10;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...INK);
  for (const line of input.lines) {
    doc.text(line.label, margin + 3, y, { maxWidth: 140 });
    doc.text(careInvoiceEuros(line.cents), right - 3, y, { align: "right" });
    y += 8;
  }

  if (input.vatLiable === true) {
    y += 2;
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text("Hors taxes", margin + 3, y);
    doc.text(careInvoiceEuros(vat.htCents), right - 3, y, { align: "right" });
    y += 5;
    doc.text("TVA 20 %", margin + 3, y);
    doc.text(careInvoiceEuros(vat.vatCents), right - 3, y, { align: "right" });
    y += 6;
    doc.setTextColor(...INK);
    doc.setFontSize(10);
  } else {
    y += 4;
  }

  doc.setFillColor(...RED);
  doc.roundedRect(margin, y - 7, pageW - margin * 2, 14, 3, 3, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...ON_BERRY);
  doc.text("Total", margin + 3, y + 2);
  doc.text(careInvoiceEuros(total), right - 3, y + 2, { align: "right" });

  y += 22;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  const notice =
    input.vatLiable === true
      ? `Facture émise par ${issuerName}. ${careVatNotice(true)} Les montants indiqués sont TTC, TVA comprise. Prise de rendez-vous via Byound Care.`
      : `Facture émise par ${issuerName}. ${careVatNotice(false)} Prise de rendez-vous via Byound Care.`;
  doc.text(notice, margin, y, { maxWidth: pageW - margin * 2 });

  doc.setFillColor(...RED);
  doc.rect(0, 292, pageW, 5, "F");

  return doc;
}

export function careInvoicePdfBuffer(input: CareInvoicePdfInput): Buffer {
  const doc = buildCareInvoicePdf(input);
  return Buffer.from(doc.output("arraybuffer") as ArrayBuffer);
}
