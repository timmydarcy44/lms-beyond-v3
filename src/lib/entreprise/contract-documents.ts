export type ClientDocKind = "devis" | "convention" | "invoice";

export type ClientDocumentRow = {
  id: string;
  kind: ClientDocKind;
  title: string;
  number: string | null;
  courseTitle: string;
  issuedAt: string | null;
  amountHtCents: number | null;
  href: string;
};

export function isVisibleClientDocument(input: {
  kind: string;
  sentAt?: string | null;
}): boolean {
  if (input.kind === "devis" || input.kind === "convention") {
    return Boolean(input.sentAt);
  }
  return input.kind === "invoice";
}

export function clientDocLabel(kind: ClientDocKind): string {
  if (kind === "devis") return "Devis";
  if (kind === "convention") return "Convention";
  return "Facture";
}
