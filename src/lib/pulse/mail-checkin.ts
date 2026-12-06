import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import { createPulseMailToken, signPulseBundle, signPulseToken } from "@/lib/pulse/mail-token";
import { PULSE_FIXED_QUESTIONS, rotatingQuestionForMonth, type PulseFixedKey } from "@/lib/pulse/questions";
import { pulseWindowState } from "@/lib/pulse/week";
import type { SupabaseClient } from "@supabase/supabase-js";

const KEYS: PulseFixedKey[] = ["mood", "energy", "workload", "support", "recognition"];

export async function createPulseMailCheckin(
  db: SupabaseClient,
  input: { userId: string; week: string; expiresAt: string; origin?: string; persist?: boolean },
) {
  const origin = input.origin || BYOUND_PUBLIC_ORIGIN;
  const token = createPulseMailToken();
  if (input.persist !== false) {
    const { error } = await db.from("pulse_mail_tokens").insert({
      token,
      user_id: input.userId,
      week: input.week,
      expires_at: input.expiresAt,
    });
    if (error) throw error;
  }
  const base = `${origin}/api/pulse/mail-answer?token=${token}`;
  const tokenSig = signPulseToken(token);
  const formAction = `${base}&sig=${tokenSig}`;

  const hrefFor = (partial: Partial<Record<PulseFixedKey, number>> & { rotating?: number }) => {
    const params = new URLSearchParams({ token, sig: signPulseBundle({ token, ...partial }) });
    for (const key of KEYS) {
      const value = partial[key];
      if (value != null) params.set(key, String(value));
    }
    if (partial.rotating != null) params.set("rotating", String(partial.rotating));
    return `${origin}/api/pulse/mail-answer?${params.toString()}`;
  };

  const faces = PULSE_FIXED_QUESTIONS[0].faces.map((face) => ({
    label: face.label,
    emoji: face.emoji,
    href: hrefFor({ mood: face.value }),
  }));

  const window = pulseWindowState();
  const rotating = rotatingQuestionForMonth(window.year, window.monthIndex0);
  const scales = PULSE_FIXED_QUESTIONS.slice(1).map((question) => ({
    prompt: question.prompt,
    low: question.low,
    high: question.high,
    links: [1, 2, 3, 4, 5].map((value) => ({
      value,
      href: hrefFor({ [question.key]: value } as Partial<Record<PulseFixedKey, number>>),
    })),
  }));
  scales.push({
    prompt: rotating.prompt,
    low: "Pas du tout",
    high: "Tout à fait",
    optional: true,
    links: [1, 2, 3, 4, 5].map((value) => ({
      value,
      href: hrefFor({ rotating: value }),
    })),
  });

  return { token, formAction, faces, scales, rotating };
}

export function fridayExpiryIso(weekMonday: string) {
  const [y, m, d] = weekMonday.split("-").map(Number);
  const friday = new Date(Date.UTC(y, m - 1, d + 4, 22, 59, 59));
  return friday.toISOString();
}
