import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

function masterKey(): Buffer | null {
  const raw = process.env.PULSE_HISTORY_KEY?.trim();
  if (raw && /^[0-9a-fA-F]{64}$/.test(raw)) return Buffer.from(raw, "hex");
  if (process.env.NODE_ENV === "test" || process.env.VITEST) {
    return createHash("sha256").update("pulse-test-key-not-for-prod").digest();
  }
  return null;
}

function derivedKey(userId: string): Buffer | null {
  const master = masterKey();
  if (!master) return null;
  return createHash("sha256").update(Buffer.concat([master, Buffer.from(userId, "utf8")])).digest();
}

export function pulseHistoryKeyConfigured() {
  return Boolean(masterKey());
}

export function encryptPulseHistory(userId: string, payload: unknown): string {
  const key = derivedKey(userId);
  if (!key) throw new Error("PULSE_HISTORY_KEY_MISSING");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const json = Buffer.from(JSON.stringify(payload), "utf8");
  const enc = Buffer.concat([cipher.update(json), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString("base64");
}

export function decryptPulseHistory<T>(userId: string, blob: string): T {
  const key = derivedKey(userId);
  if (!key) throw new Error("PULSE_HISTORY_KEY_MISSING");
  const buf = Buffer.from(blob, "base64");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const data = buf.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const json = Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  return JSON.parse(json) as T;
}
