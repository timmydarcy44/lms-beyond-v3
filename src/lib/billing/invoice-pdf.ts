import { readFileSync } from "node:fs";
import { join } from "node:path";
import { jsPDF } from "jspdf";
import type { VatMode } from "@/lib/billing/amounts";
import { vatLegalMention } from "@/lib/billing/amounts";
import {
  BYOUND_COMPANY,
  companyPostalAddress,
  formatNda,
  ndaActivityDeclaration,
  resolveOfNda,
} from "@/lib/company";
import { formatEuro } from "@/lib/money/format-euro";

const PAGE = { w: 210, h: 297 };
const C = {
  navy: [7, 12, 28] as const,
  muted: [91, 99, 128] as const,
  ink: [7, 12, 28] as const,
  line: [220, 220, 228] as const,
  cream: [244, 244, 241] as const,
  white: [255, 255, 255] as const,
};
const LOGO_RATIO = 1024 / 341;

function logoDataUrl(): string | null {
  const roots = [
    join(process.cwd(), "public", "brand"),
    join(process.cwd(), "src", "lib", "brand"),
  ];
  for (const root of roots) {
    try {
      const buf = readFileSync(join(root, "logo-byound-blanc.png"));
      if (buf.length) return `data:image/png;base64,${buf.toString("base64")}`;
    } catch {
      /* suivant */
    }
  }
  return null;
}

export type InvoicePdfInput = {
  number: string;
  issuedAt: Date;
  dueAt: Date | null;
  objectLabel: string;
  htCents: number;
  tvaCents: number;
  ttcCents: number;
  vatMode: VatMode;
  quoteNumber?: string | null;
  client: {
    name: string;
    siret?: string | null;
    addressLine?: string | null;
    addressZip?: string | null;
    addressCity?: string | null;
  };
};

export function invoicePdfFilename(number: string): string {
  const safe = String(number || "facture").replace(/[^\w.-]+/g, "-");
  return `${safe}.pdf`;
}

export function buildOrgInvoicePdf(input: InvoicePdfInput): Buffer {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const o = BYOUND_COMPANY;
  const margin = 16;

  doc.setFillColor(...C.navy);
  doc.rect(0, 0, PAGE.w, 28, "F");
  const logo = logoDataUrl();
  if (logo) {
    try {
      const h = 10;
      doc.addImage(logo, "PNG", margin, 9, h * LOGO_RATIO, h);
    } catch {
      doc.setTextColor(...C.white);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text("Byound", margin, 18);
    }
  } else {
    doc.setTextColor(...C.white);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("Byound", margin, 18);
  }
  doc.setTextColor(...C.white);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("FACTURE", PAGE.w - margin, 18, { align: "right" });

  let y = 40;
  doc.setTextColor(...C.ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(o.legal_name, margin, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...C.muted);
  for (const line of [
    companyPostalAddress(o),
    o.siret ? `SIRET ${o.siret}` : null,
    `NDA ${formatNda(resolveOfNda(o.nda))}`,
    o.vat_intra ? `TVA ${o.vat_intra}` : null,
    o.email,
  ].filter(Boolean) as string[]) {
    doc.text(line, margin, y);
    y += 4.2;
  }

  const issued = input.issuedAt.toLocaleDateString("fr-FR");
  const due = input.dueAt ? input.dueAt.toLocaleDateString("fr-FR") : null;
  doc.setTextColor(...C.ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(`N° ${input.number}`, PAGE.w - margin, 40, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...C.muted);
  doc.text(`Date d'emission : ${issued}`, PAGE.w - margin, 46, { align: "right" });
  if (due) {
    doc.text(`Echeance : ${due}`, PAGE.w - margin, 51, { align: "right" });
  }
  if (input.quoteNumber) {
    doc.text(`Devis ${input.quoteNumber}`, PAGE.w - margin, due ? 56 : 51, { align: "right" });
  }

  y += 8;
  doc.setTextColor(...C.ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Client", margin, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(input.client.name, margin, y);
  y += 4.5;
  doc.setTextColor(...C.muted);
  doc.setFontSize(9);
  const clientAddr = [
    input.client.addressLine,
    [input.client.addressZip, input.client.addressCity].filter(Boolean).join(" "),
    input.client.siret ? `SIRET ${input.client.siret}` : null,
  ].filter(Boolean) as string[];
  for (const line of clientAddr) {
    doc.text(line, margin, y);
    y += 4.2;
  }

  y += 10;
  doc.setFillColor(...C.cream);
  doc.roundedRect(margin, y, PAGE.w - margin * 2, 14, 2, 2, "F");
  doc.setTextColor(...C.muted);
  doc.setFontSize(8);
  doc.text("Prestation", margin + 4, y + 5.5);
  doc.text("Montant HT", PAGE.w - margin - 4, y + 5.5, { align: "right" });
  doc.setTextColor(...C.ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  const label = input.objectLabel.slice(0, 90);
  doc.text(label, margin + 4, y + 11);
  doc.setFont("helvetica", "normal");
  doc.text(formatEuro(input.htCents), PAGE.w - margin - 4, y + 11, { align: "right" });

  y += 28;
  const right = PAGE.w - margin;
  const row = (caption: string, value: string, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(10);
    doc.setTextColor(...C.ink);
    doc.text(caption, right - 55, y);
    doc.text(value, right, y, { align: "right" });
    y += 6;
  };
  row("Total HT", formatEuro(input.htCents));
  row("TVA", formatEuro(input.tvaCents));
  row("Total TTC", formatEuro(input.ttcCents), true);

  const mention = vatLegalMention(input.vatMode);
  if (mention) {
    y += 4;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...C.muted);
    doc.text(mention, margin, y, { maxWidth: PAGE.w - margin * 2 });
    y += 10;
  }

  y = Math.max(y, 240);
  doc.setDrawColor(...C.line);
  doc.line(margin, y, PAGE.w - margin, y);
  y += 8;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...C.muted);
  doc.text(
    "Facture emise dans Byound. Document interne : il ne constitue pas une transmission a une plateforme de dematerialisation (PDP).",
    margin,
    y,
    { maxWidth: PAGE.w - margin * 2 },
  );
  y += 8;
  doc.text(
    "Correction uniquement par avoir. Mentions emetteur : SAS Byound Business.",
    margin,
    y,
    { maxWidth: PAGE.w - margin * 2 },
  );
  y += 8;
  doc.text(ndaActivityDeclaration(o.nda), margin, y, {
    maxWidth: PAGE.w - margin * 2,
  });

  return Buffer.from(doc.output("arraybuffer"));
}
