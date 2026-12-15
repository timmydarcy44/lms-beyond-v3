/** Price IDs Stripe Nevo autorisés (serveur). Jamais le priceId client hors de cette liste. */
export function nevoAllowedPriceIds(): Set<string> {
  const raw = [
    process.env.NEVO_STRIPE_ALLOWED_PRICE_IDS,
    process.env.NEVO_STRIPE_LEGACY_PRICE_IDS,
    process.env.NEVO_STRIPE_ANNUAL_PRICE_ID,
    process.env.NEVO_STRIPE_MONTHLY_PRICE_ID,
    process.env.NEXT_PUBLIC_STRIPE_ANNUAL_PRICE_ID,
    process.env.NEXT_PUBLIC_STRIPE_MONTHLY_PRICE_ID,
  ]
    .filter(Boolean)
    .join(",");
  return new Set(
    raw
      .split(",")
      .map((id) => id.trim())
      .filter((id) => id.startsWith("price_")),
  );
}

export function isNevoPriceIdAllowed(priceId: string | null | undefined): boolean {
  if (!priceId || typeof priceId !== "string") return false;
  const allowed = nevoAllowedPriceIds();
  return allowed.size > 0 && allowed.has(priceId);
}
