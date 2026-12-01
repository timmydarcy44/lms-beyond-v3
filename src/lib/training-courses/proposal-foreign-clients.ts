type OrgName = { id: string; name: string | null };

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const SKIP = new Set([
  "byound",
  "beyond",
  "edge",
  "edgebs",
  "france",
  "sas",
  "sarl",
  "test",
  "demo",
  "formation",
  "groupe",
]);

export function collectProposalHaystack(input: Record<string, unknown>): string {
  const parts: string[] = [];
  const push = (value: unknown) => {
    if (value == null) return;
    if (Array.isArray(value)) {
      value.forEach(push);
      return;
    }
    if (typeof value === "object") {
      Object.values(value as Record<string, unknown>).forEach(push);
      return;
    }
    const text = String(value).trim();
    if (text) parts.push(text);
  };
  [
    "title",
    "short_description",
    "long_description",
    "specific_needs",
    "prerequisites",
    "objectives",
    "audience",
    "skills",
    "program_structure",
    "proposal_eval_before",
    "proposal_eval_during",
    "proposal_eval_after",
    "trainer_name",
    "trainer_headline",
  ].forEach((key) => push(input[key]));
  return parts.join(" \n ");
}

export function findForeignClientMentions(
  haystack: string,
  currentOrgId: string,
  orgs: OrgName[],
): string[] {
  const blob = ` ${normalize(haystack)} `;
  if (!blob.trim()) return [];
  const hits: string[] = [];
  const seen = new Set<string>();

  for (const org of orgs) {
    if (!org.id || org.id === currentOrgId) continue;
    const name = (org.name ?? "").trim();
    if (name.length < 4) continue;
    const key = normalize(name);
    if (!key || key.length < 4 || SKIP.has(key) || seen.has(key)) continue;
    if (blob.includes(` ${key} `)) {
      seen.add(key);
      hits.push(name);
    }
  }
  return hits;
}
