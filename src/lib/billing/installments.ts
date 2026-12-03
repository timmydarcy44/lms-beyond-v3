export const PARTICULIER_FIRST_SHARE_BPS = 3000;

export type BuyerKind = "particulier" | "professionnel";
export type InstallmentKind = "full" | "deposit" | "balance";

export type QuoteAmounts = {
  htCents: number;
  tvaCents: number;
  ttcCents: number;
};

export type InvoiceInstallment = QuoteAmounts & {
  kind: InstallmentKind;
  shareBps: number;
  remainingHtCents: number;
  remainingTvaCents: number;
  remainingTtcCents: number;
  quoteHtCents: number;
  quoteTvaCents: number;
  quoteTtcCents: number;
};

export function isBuyerKind(value: unknown): value is BuyerKind {
  return value === "particulier" || value === "professionnel";
}

export function defaultBuyerKindForAccount(input: {
  name?: string | null;
  siret?: string | null;
}): BuyerKind {
  const siret = String(input.siret ?? "").replace(/\D/g, "");
  if (siret.length === 14) return "professionnel";
  return "particulier";
}

function cents(value: unknown) {
  const n = Math.round(Number(value) || 0);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function shareOf(total: number, bps: number) {
  return Math.round((cents(total) * bps) / 10_000);
}

export type PaymentMode = "full" | "deposit";

function sliceFromHt(
  quoteHt: number,
  quoteTva: number,
  quoteTtc: number,
  billed: number,
  thisHt: number,
  kind: InstallmentKind,
): InvoiceInstallment {
  const remainingBefore = quoteHt - billed;
  const ht = Math.min(Math.max(0, thisHt), remainingBefore);
  const share = quoteHt > 0 ? ht / quoteHt : 0;
  const tva = Math.round(quoteTva * share);
  const ttc = Math.round(quoteTtc * share);
  const remainingHt = quoteHt - billed - ht;
  return {
    kind,
    shareBps: Math.round(share * 10_000),
    htCents: ht,
    tvaCents: tva,
    ttcCents: ttc,
    remainingHtCents: remainingHt,
    remainingTvaCents: Math.max(0, quoteTva - Math.round(quoteTva * ((billed + ht) / quoteHt))),
    remainingTtcCents: Math.max(0, quoteTtc - Math.round(quoteTtc * ((billed + ht) / quoteHt))),
    quoteHtCents: quoteHt,
    quoteTvaCents: quoteTva,
    quoteTtcCents: quoteTtc,
  };
}

export function nextInvoiceInstallment(
  quote: QuoteAmounts,
  billedHtCents: number,
  buyerKind: BuyerKind,
  opts?: { mode?: PaymentMode; depositHtCents?: number | null },
): InvoiceInstallment | null {
  const quoteHt = cents(quote.htCents);
  const quoteTva = cents(quote.tvaCents);
  const quoteTtc = cents(quote.ttcCents) || quoteHt + quoteTva;
  const billed = Math.max(0, cents(billedHtCents));
  if (quoteHt <= 0 || billed >= quoteHt) return null;

  const remaining = quoteHt - billed;
  if (billed > 0) {
    return sliceFromHt(quoteHt, quoteTva, quoteTtc, billed, remaining, "balance");
  }

  const mode = opts?.mode ?? (buyerKind === "particulier" ? "deposit" : "full");
  if (mode === "full") {
    return sliceFromHt(quoteHt, quoteTva, quoteTtc, billed, remaining, "full");
  }

  const requested =
    opts?.depositHtCents != null && opts.depositHtCents > 0
      ? Math.round(opts.depositHtCents)
      : shareOf(quoteHt, PARTICULIER_FIRST_SHARE_BPS);
  const ht = Math.min(Math.max(1, requested), remaining);
  return sliceFromHt(quoteHt, quoteTva, quoteTtc, billed, ht, ht >= remaining ? "full" : "deposit");
}

export function installmentLabel(kind: InstallmentKind, shareBps?: number): string {
  if (kind === "deposit") {
    const pct = shareBps != null ? Math.round(shareBps / 100) : PARTICULIER_FIRST_SHARE_BPS / 100;
    return `Acompte ${pct} %`;
  }
  if (kind === "balance") return "Solde";
  return "Facture";
}

export function quoteIssueGate(input: {
  hasDevis: boolean;
  conventionSentAt: string | null;
  amountHtCents: number;
  amountTvaCents?: number;
  amountTtcCents?: number;
  billedHtCents: number;
  buyerKind: BuyerKind;
  mode?: PaymentMode;
  depositHtCents?: number | null;
}): { canIssue: boolean; blockedReason: string | null; installment: InvoiceInstallment | null } {
  if (!input.hasDevis) {
    return { canIssue: false, blockedReason: "Aucun devis sur ce dossier.", installment: null };
  }
  if (input.buyerKind === "professionnel" && !input.conventionSentAt) {
    return {
      canIssue: false,
      blockedReason: "La convention n’a pas encore été envoyée.",
      installment: null,
    };
  }
  if (input.amountHtCents <= 0) {
    return { canIssue: false, blockedReason: "Montant HT manquant sur le devis.", installment: null };
  }
  const installment = nextInvoiceInstallment(
    {
      htCents: input.amountHtCents,
      tvaCents: input.amountTvaCents ?? 0,
      ttcCents: input.amountTtcCents ?? input.amountHtCents + (input.amountTvaCents ?? 0),
    },
    input.billedHtCents,
    input.buyerKind,
    { mode: input.mode, depositHtCents: input.depositHtCents },
  );
  if (!installment) {
    return { canIssue: false, blockedReason: "Facture déjà émise pour ce devis.", installment: null };
  }
  return { canIssue: true, blockedReason: null, installment };
}
