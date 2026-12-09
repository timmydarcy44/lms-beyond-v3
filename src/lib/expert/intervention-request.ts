import { sendEmail } from "@/lib/email/resend-client";
import { getServiceRoleClient } from "@/lib/supabase/server";

const hits = new Map<string, { count: number; resetAt: number }>();

export function interventionRequestRateLimited(key: string, max = 5, windowMs = 60 * 60 * 1000) {
  const now = Date.now();
  const current = hits.get(key);
  if (!current || current.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  if (current.count >= max) return true;
  current.count += 1;
  return false;
}

export async function createInterventionRequest(input: {
  expertId: string;
  expertName: string;
  company: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  need: string;
  headcount: string;
  periodLabel: string;
  formationTitle: string;
}) {
  const db = getServiceRoleClient();
  if (!db) return { ok: false as const, error: "Service indisponible" };
  const { error } = await db.from("expert_intervention_requests").insert({
    expert_id: input.expertId,
    company: input.company,
    contact_name: input.contactName,
    contact_email: input.contactEmail,
    contact_phone: input.contactPhone || null,
    need: input.need,
    headcount: input.headcount || null,
    period_label: input.periodLabel || null,
    formation_title: input.formationTitle || null,
    status: "nouvelle",
  });
  if (error) return { ok: false as const, error: error.message };
  await sendEmail({
    to: input.contactEmail,
    subject: `Votre demande d’intervention — ${input.expertName}`,
    html: `<p>Bonjour ${input.contactName},</p><p>Nous avons bien reçu votre demande d’intervention pour ${input.expertName}. Un conseiller Byound vous répond sous 48 h.</p><p>Byound</p>`,
  });
  await sendEmail({
    to: "contact@byound.fr",
    subject: `Nouvelle demande d’intervention — ${input.expertName}`,
    html: `<p>Entreprise : ${input.company}</p><p>Contact : ${input.contactName} (${input.contactEmail})</p><p>Besoin : ${input.need}</p>`,
  });
  return { ok: true as const };
}
