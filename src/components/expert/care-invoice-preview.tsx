"use client";

import { useMemo } from "react";
import { buildCareInvoiceHtml, type CareInvoicePdfInput } from "@/lib/expert/care-invoice";

export function CareInvoicePreview({ input }: { input: CareInvoicePdfInput }) {
  const linesKey = JSON.stringify(input.lines);
  const html = useMemo(
    () => buildCareInvoiceHtml(input),
    [
      input.invoiceNumber,
      input.expertName,
      input.expertHeadline,
      input.expertEmail,
      input.legalName,
      input.siret,
      input.taxIdKind,
      input.legalAddress,
      input.legalPhone,
      input.legalEmail,
      input.vatLiable,
      input.clientFirstName,
      input.clientLastName,
      input.clientEmail,
      input.clientAddressLine,
      input.clientPostalCode,
      input.clientCity,
      input.followUpLabel,
      linesKey,
    ],
  );
  return (
    <div className="overflow-hidden rounded-[20px] border border-[#1E2130] bg-[#1A1C24]">
      <iframe
        title="Aperçu de la facture envoyée au client"
        className="h-[720px] w-full bg-[#F6F4F2]"
        srcDoc={html}
      />
    </div>
  );
}
