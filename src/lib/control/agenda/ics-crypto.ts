import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

function encryptionKey(): Buffer {
  const raw = process.env.AGENDA_ICS_ENCRYPTION_KEY?.trim();
  if (!raw) throw new Error("AGENDA_ICS_ENCRYPTION_KEY manquant");
  if (/^[0-9a-fA-F]{64}$/.test(raw)) return Buffer.from(raw, "hex");
  if (/^[A-Za-z0-9+/=]+$/.test(raw) && raw.length >= 44) {
    const buf = Buffer.from(raw, "base64");
    if (buf.length === 32) return buf;
  }
  return createHash("sha256").update(raw).digest();
}

export function encryptIcsUrl(url: string): string {
  const key = encryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(url, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64");
}

export function decryptIcsUrl(payload: string): string | null {
  if (!payload) return null;
  try {
    const buf = Buffer.from(payload, "base64");
    if (buf.length < 29) return null;
    const key = encryptionKey();
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const data = buf.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

export function newFeedToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashFeedToken(token: string): string {
  return createHash("sha256").update(token.trim()).digest("hex");
}

export function icsHostFromUrl(url: string): string {
  try {
    return new URL(normalizeIcsUrl(url)).hostname;
  } catch {
    return "";
  }
}

const GOOGLE_ICS_HELP =
  "Ce lien est une page Google, pas un fichier iCal. Dans Google Agenda : Paramètres (engrenage) → Paramètres → cliquez votre agenda à gauche → Intégrer l’agenda → copiez « Adresse secrète au format iCal » (le lien se termine par /basic.ics).";

export function normalizeIcsUrl(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.toLowerCase().startsWith("webcal://")) return `https://${trimmed.slice("webcal://".length)}`;
  return trimmed;
}

function decodeGoogleCid(cid: string): string {
  try {
    const decoded = Buffer.from(cid, "base64").toString("utf8").trim();
    if (decoded.includes("@") || decoded.includes("group.calendar.google.com")) return decoded;
  } catch {
    /* cid parfois déjà en clair */
  }
  return cid.trim();
}

/** Transforme un lien de partage / embed Google en URL iCal publique si possible. */
export function googleShareToIcsUrl(parsed: URL): string | null {
  const host = parsed.hostname.toLowerCase();
  if (!host.endsWith("google.com") || !host.includes("calendar")) return null;
  if (parsed.pathname.includes("/ical/") && parsed.pathname.endsWith(".ics")) return parsed.toString();
  const src = parsed.searchParams.get("src");
  const cid = parsed.searchParams.get("cid");
  const calendarId = src?.trim() || (cid ? decodeGoogleCid(cid) : "");
  if (!calendarId) return null;
  return `https://calendar.google.com/calendar/ical/${encodeURIComponent(calendarId)}/public/basic.ics`;
}

export function assertPublicHttpsIcsUrl(raw: string): { ok: true; url: string; host: string } | { ok: false; error: string } {
  let parsed: URL;
  try {
    parsed = new URL(normalizeIcsUrl(raw));
  } catch {
    return { ok: false, error: "URL invalide" };
  }
  if (parsed.protocol !== "https:") return { ok: false, error: "HTTPS uniquement" };
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host === "::1" ||
    host === "0.0.0.0" ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^169\.254\./.test(host)
  ) {
    return { ok: false, error: "Hôte non autorisé" };
  }
  const googleIcs = googleShareToIcsUrl(parsed);
  if (googleIcs) {
    parsed = new URL(googleIcs);
  } else if (host.includes("calendar.google.com") && !parsed.pathname.includes("/ical/")) {
    return { ok: false, error: GOOGLE_ICS_HELP };
  }
  return { ok: true, url: parsed.toString(), host: parsed.hostname };
}
