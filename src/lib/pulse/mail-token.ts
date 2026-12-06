import { createHmac, randomBytes, timingSafeEqual } from "crypto";

function secret() {
  return process.env.PULSE_MAIL_TOKEN_SECRET?.trim() || process.env.CRON_SECRET?.trim() || "";
}

export function createPulseMailToken() {
  return randomBytes(24).toString("hex");
}

export function signPulseMoodPayload(input: { token: string; userId: string; week: string; mood: number }) {
  const key = secret();
  if (!key) return "";
  return createHmac("sha256", key).update(`${input.token}:${input.userId}:${input.week}:${input.mood}`).digest("hex");
}

export function signPulseToken(token: string) {
  const key = secret();
  if (!key) return "";
  return createHmac("sha256", key).update(`token:${token}`).digest("hex");
}

export function verifyPulseToken(token: string, signature: string) {
  return safeEq(signPulseToken(token), signature);
}

export function signPulseBundle(input: { token: string } & Record<string, number | undefined>) {
  const key = secret();
  if (!key) return "";
  const body = ["mood", "energy", "workload", "support", "recognition", "rotating"]
    .map((k) => `${k}=${input[k] ?? ""}`)
    .join("&");
  return createHmac("sha256", key).update(`${input.token}:${body}`).digest("hex");
}

export function verifyPulseBundle(input: { token: string; signature: string } & Record<string, number | undefined>) {
  return safeEq(signPulseBundle(input), input.signature);
}

function safeEq(expected: string, given: string) {
  if (!expected || !given) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function signPulseUnsubscribe(userId: string) {
  const key = secret();
  if (!key) return "";
  return createHmac("sha256", key).update(`unsub:${userId}`).digest("hex");
}

export function verifyPulseUnsubscribe(userId: string, signature: string) {
  const expected = signPulseUnsubscribe(userId);
  if (!expected || !signature) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function verifyPulseMoodPayload(input: {
  token: string;
  userId: string;
  week: string;
  mood: number;
  signature: string;
}) {
  const expected = signPulseMoodPayload(input);
  if (!expected || !input.signature) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(input.signature);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
