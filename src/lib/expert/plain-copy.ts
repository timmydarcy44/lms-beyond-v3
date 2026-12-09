const HYPE =
  /\b(extraordinaire|sensationnel(le)?|révolutionnaire|incontournable|unique en son genre|incroyable|exceptionnel(le)?)\b/gi;

export function stripMarkdownCopy(value: unknown) {
  return String(value ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/(^|\s)\*([^*\n]+)\*(?=\s|$)/g, "$1$2")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/\*{2,}/g, "")
    .replace(HYPE, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function firstSentence(value: unknown, max = 140) {
  const text = stripMarkdownCopy(value).replace(/\s+/g, " ");
  if (!text) return "";
  const cut = text.split(/(?<=[.!?])\s+/)[0] || text;
  return cut.length <= max ? cut : `${cut.slice(0, max - 1).trim()}…`;
}

export function stripLineList(value: unknown) {
  return stripMarkdownCopy(value)
    .split("\n")
    .map((line) => line.replace(/^[-*•]\s*/, "").replace(/^\d+[.)]\s*/, "").trim())
    .filter(Boolean);
}
