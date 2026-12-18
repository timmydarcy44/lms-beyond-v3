export function entrepriseCatalogDetailPath(
  id: string,
  query?: Record<string, string | undefined | null>,
): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    const trimmed = String(value ?? "").trim();
    if (trimmed) qs.set(key, trimmed);
  }
  const suffix = qs.toString();
  return `/dashboard/entreprise/formations/demander/${encodeURIComponent(id)}${suffix ? `?${suffix}` : ""}`;
}
