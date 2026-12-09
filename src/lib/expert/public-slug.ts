export function slugifyExpertName(firstName: string, lastName: string) {
  const map: Record<string, string> = {
    à: "a",
    á: "a",
    â: "a",
    ä: "a",
    ã: "a",
    å: "a",
    ç: "c",
    è: "e",
    é: "e",
    ê: "e",
    ë: "e",
    ì: "i",
    í: "i",
    î: "i",
    ï: "i",
    ñ: "n",
    ò: "o",
    ó: "o",
    ô: "o",
    ö: "o",
    õ: "o",
    ù: "u",
    ú: "u",
    û: "u",
    ü: "u",
    ý: "y",
    ÿ: "y",
  };
  const raw = `${firstName} ${lastName}`
    .trim()
    .toLowerCase()
    .split("")
    .map((char) => map[char] ?? char)
    .join("");
  const slug = raw.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug || "expert";
}

export function nextExpertSlug(base: string, taken: Set<string>) {
  const root = slugifyExpertName(base, "") === "expert" && !base.includes(" ") ? slugifyExpertName(base, "x").replace(/-x$/, "") || base : base;
  const normalized = root.replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "") || "expert";
  if (!taken.has(normalized)) return normalized;
  let n = 2;
  while (taken.has(`${normalized}-${n}`)) n += 1;
  return `${normalized}-${n}`;
}
