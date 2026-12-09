export type PublicDomainGroup = {
  domain: string;
  items: string[];
};

export function groupSpecialties(specialties: string[]): PublicDomainGroup[] {
  const map = new Map<string, string[]>();
  for (const raw of specialties) {
    const value = raw.trim();
    if (!value) continue;
    const split = value.split(" › ");
    const domain = split.length > 1 ? split[0].trim() : "Autres";
    const item = split.length > 1 ? split.slice(1).join(" › ").trim() : value;
    const list = map.get(domain) ?? [];
    if (!list.includes(item)) list.push(item);
    map.set(domain, list);
  }
  return [...map.entries()].map(([domain, items]) => ({ domain, items }));
}

export function parseApproachPoints(raw: unknown): Array<{ title: string; line: string }> {
  if (!Array.isArray(raw)) return [];
  return raw
    .flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const row = item as { title?: unknown; line?: unknown };
      const title = String(row.title ?? "").trim();
      const line = String(row.line ?? "").trim();
      if (!title || !line) return [];
      return [{ title: title.slice(0, 80), line: line.slice(0, 160) }];
    })
    .slice(0, 3);
}
