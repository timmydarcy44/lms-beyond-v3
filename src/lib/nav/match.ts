import type { NavEntryConfig, NavItemConfig, NavItemQuery } from "@/lib/nav/types";

export function splitHref(href: string): { path: string; params: URLSearchParams } {
  const q = href.indexOf("?");
  if (q < 0) return { path: href, params: new URLSearchParams() };
  return { path: href.slice(0, q), params: new URLSearchParams(href.slice(q + 1)) };
}

export function queryMatches(search: string, query?: NavItemQuery): boolean {
  if (!query) return true;
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const value = params.get(query.param);
  if (query.absent) return !value;
  if (query.in?.length) return Boolean(value && query.in.includes(value));
  return true;
}

function pathMatches(pathname: string, path: string, match?: "exact" | "prefix") {
  if (match === "exact" || path === "/dashboard/entreprise" || path === "/super") return pathname === path;
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function isItemActive(
  pathname: string,
  search: string,
  href: string,
  match?: "exact" | "prefix",
  query?: NavItemQuery,
  alsoPrefix?: string[],
  excludePrefix?: string[],
): boolean {
  const { path } = splitHref(href);
  if (excludePrefix?.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) return false;
  const pathOk =
    pathMatches(pathname, path, match) ||
    (alsoPrefix ?? []).some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  if (!pathOk) return false;
  return queryMatches(search, query);
}

export function itemIsActive(
  pathname: string,
  search: string,
  item: Pick<NavItemConfig, "href" | "match" | "query" | "alsoPrefix" | "excludePrefix">,
) {
  return isItemActive(pathname, search, item.href, item.match, item.query, item.alsoPrefix, item.excludePrefix);
}

export function flattenNavItems(entries: NavEntryConfig[]): NavItemConfig[] {
  const items: NavItemConfig[] = [];
  for (const entry of entries) {
    if (entry.type === "link") {
      items.push({
        id: entry.id,
        label: entry.label,
        href: entry.href,
        icon: entry.icon,
        match: entry.match,
        countKey: entry.countKey,
        query: entry.query,
        alsoPrefix: entry.alsoPrefix,
        excludePrefix: entry.excludePrefix,
        hardNav: entry.hardNav,
      });
    } else if (entry.type === "theme") {
      items.push(...entry.theme.items.filter((item) => !item.soon && item.href));
    } else if (entry.type === "group") {
      items.push(...flattenNavItems(entry.children));
    }
  }
  return items;
}

export function groupContainsActive(
  children: NavEntryConfig[],
  pathname: string,
  search: string,
): boolean {
  return flattenNavItems(children).some((item) => itemIsActive(pathname, search, item));
}

export function themeContainsActive(
  items: NavItemConfig[],
  pathname: string,
  search: string,
): boolean {
  return items.some((item) => item.href && itemIsActive(pathname, search, item));
}

export function urgentSumForItems(
  items: NavItemConfig[],
  counts: Record<string, { value: number; tone: string }>,
): number {
  return items.reduce((sum, item) => {
    const count = item.countKey ? counts[item.countKey] : undefined;
    if (count && count.tone === "urgent" && count.value > 0) return sum + count.value;
    return sum;
  }, 0);
}
