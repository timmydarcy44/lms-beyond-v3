import {
  JESSICA_CONTENTIN_EMAIL,
  JESSICA_CONTENTIN_PHONE_DISPLAY,
} from "@/lib/jessica-contentin/studio-config";

export const JESSICA_INVOICE_SECTION_TITLE_DEFAULT = "Consultation psychopédagogique";

/** Identité légale figée des factures Jessica (cabinet). */
export const JESSICA_INVOICE_ISSUER = {
  legalName: "Jessica CONTENTIN",
  title: "Professeure et psychopédagogue certifiée",
  siren: "981184898",
  rpps: "10109804632",
  address1: "134 rue Elise Deroche",
  address2: "14760 Bretteville-sur-Odon",
  phone: JESSICA_CONTENTIN_PHONE_DISPLAY,
  email: JESSICA_CONTENTIN_EMAIL,
} as const;

export const JESSICA_PRESTATION_OPTIONS = [
  { value: "consultation", label: "Consultation", defaultPrice: 95 },
  { value: "test_mai", label: "Test MAI", defaultPrice: 120 },
  { value: "test_stress", label: "Test de stress", defaultPrice: 80 },
  { value: "formation", label: "Formation", defaultPrice: 0 },
  { value: "autre", label: "Autres", defaultPrice: 0 },
] as const;

export type JessicaPrestationType = (typeof JESSICA_PRESTATION_OPTIONS)[number]["value"];

export type JessicaInvoiceLineItem = {
  prestation_type: JessicaPrestationType;
  designation: string;
  quantity: number;
  unit_price_cents: number;
  service_date: string;
  formation_id?: string | null;
  custom_label?: string | null;
};

export function prestationLabel(type: JessicaPrestationType): string {
  return JESSICA_PRESTATION_OPTIONS.find((p) => p.value === type)?.label ?? type;
}

export function defaultPriceForPrestation(type: JessicaPrestationType): number {
  return JESSICA_PRESTATION_OPTIONS.find((p) => p.value === type)?.defaultPrice ?? 0;
}

export function lineItemTotalCents(line: JessicaInvoiceLineItem): number {
  return Math.round(line.quantity * line.unit_price_cents);
}

export function linesTotalCents(lines: JessicaInvoiceLineItem[]): number {
  return lines.reduce((sum, l) => sum + lineItemTotalCents(l), 0);
}

export function emptyInvoiceLine(today = new Date().toISOString().slice(0, 10)): JessicaInvoiceLineItem {
  return {
    prestation_type: "consultation",
    designation: "Consultation",
    quantity: 1,
    unit_price_cents: 9000,
    service_date: today,
  };
}

export type JessicaStoredInvoice = {
  invoice_number: string;
  client_label: string;
  client_email?: string | null;
  amount_cents: number;
  designation: string;
  section_title?: string | null;
  line_items?: JessicaInvoiceLineItem[] | null;
  payment_method: string;
  invoice_date: string;
  consultation_date?: string | null;
  include_rpps?: boolean | null;
};

export function storedInvoiceToPdfInput(invoice: JessicaStoredInvoice) {
  const lines =
    Array.isArray(invoice.line_items) && invoice.line_items.length > 0
      ? invoice.line_items
      : undefined;
  return {
    invoiceNumber: invoice.invoice_number,
    clientLabel: invoice.client_label,
    amountEuros: invoice.amount_cents / 100,
    lineItems: lines,
    sectionTitle: invoice.section_title ?? JESSICA_INVOICE_SECTION_TITLE_DEFAULT,
    invoiceDate: new Date(invoice.invoice_date),
    consultationDate: new Date(invoice.consultation_date ?? invoice.invoice_date),
    paymentMethod: invoice.payment_method,
    designation: invoice.designation,
    includeRpps: invoice.include_rpps === true,
  };
}
