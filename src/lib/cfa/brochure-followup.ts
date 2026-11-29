import type { SupabaseClient } from "@supabase/supabase-js";

import { getCfaSpecializationLabel } from "@/lib/cfa-applications";
import { cfaDarkEmailTemplate } from "@/lib/cfa-emails";
import { looksLikeTestCfaEmail } from "@/lib/cfa/admission-draft";
import { cfaCandidaterPublicUrl } from "@/lib/cfa/program-urls";
import { recordCfaTouch } from "@/lib/cfa/upsert-cfa-person";
import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import { sendEmail } from "@/lib/email/resend-client";

const J1_DETAIL = "Relance plaquette J+1";
const J3_DETAIL = "Relance plaquette J+3";
const AUTO_TYPES = new Set(["brochure_download", "email_sent", "email_opened", "follow_up", "created"]);
const HOUR = 36e5;

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function canMail(email: string) {
  return looksLikeTestCfaEmail(email) || process.env.CFA_BLOCK_LIVE_MAILS !== "1";
}

function isHumanActivity(row: { type?: string | null; created_by?: string | null; detail?: string | null }) {
  const type = String(row.type ?? "");
  const detail = String(row.detail ?? "");
  if (detail === J1_DETAIL || detail === J3_DETAIL || detail === "Rappel conseillé sous 48 h") {
    return false;
  }
  if (row.created_by) return true;
  return !AUTO_TYPES.has(type);
}

export async function runBrochureFollowup(db: SupabaseClient) {
  const prospects = await db
    .from("cfa_applications")
    .select("id, email, first_name, specialization, status, created_at, source_channel, first_touch, brochure_id")
    .in("status", ["prospect", "brochure"]);

  const rows = (prospects.data ?? []) as Array<{
    id: string;
    email: string;
    first_name: string;
    specialization: string;
    status: string;
    created_at: string;
    source_channel?: string | null;
    first_touch?: string | null;
    brochure_id?: string | null;
  }>;

  let sentJ1 = 0;
  let sentJ3 = 0;
  let skipped = 0;

  for (const person of rows) {
    const brochureLead =
      person.source_channel === "web_brochure" ||
      person.first_touch === "web_brochure" ||
      Boolean(String(person.brochure_id ?? "").trim());
    if (!brochureLead) {
      skipped += 1;
      continue;
    }
    if (!canMail(person.email)) {
      skipped += 1;
      continue;
    }

    const [touches, audits] = await Promise.all([
      db.from("cfa_person_touches").select("type, detail, created_by, created_at").eq("person_id", person.id).limit(200),
      db.from("cfa_audit_events").select("id").eq("application_id", person.id).limit(5),
    ]);
    const touchRows = (touches.data ?? []) as Array<{
      type?: string | null;
      detail?: string | null;
      created_by?: string | null;
      created_at?: string | null;
    }>;
    if ((audits.data ?? []).length > 0 || touchRows.some(isHumanActivity)) {
      skipped += 1;
      continue;
    }

    const brochureAt = touchRows
      .filter((row) => row.type === "brochure_download")
      .map((row) => Date.parse(String(row.created_at ?? "")))
      .filter((value) => !Number.isNaN(value))
      .sort((a, b) => a - b)[0];
    const origin = brochureAt || Date.parse(person.created_at);
    if (!origin || Number.isNaN(origin)) {
      skipped += 1;
      continue;
    }

    const hours = (Date.now() - origin) / HOUR;
    const hasJ1 = touchRows.some((row) => String(row.detail ?? "") === J1_DETAIL);
    const hasJ3 = touchRows.some((row) => String(row.detail ?? "") === J3_DETAIL);
    const wave =
      !hasJ1 && hours >= 24 ? "j1" : hasJ1 && !hasJ3 && hours >= 72 ? "j3" : null;
    if (!wave) {
      skipped += 1;
      continue;
    }

    const cursus = getCfaSpecializationLabel(person.specialization);
    const candidater = cfaCandidaterPublicUrl(person.specialization);
    const firstName = escapeHtml(person.first_name || "");
    const html =
      wave === "j1"
        ? cfaDarkEmailTemplate({
            eyebrow: "Byound",
            title: "Avez-vous des questions ?",
            body: `<p style="margin:0 0 14px">Bonjour ${firstName},</p><p style="margin:0 0 14px">Vous avez téléchargé la fiche du cursus <strong style="color:#ffffff">${escapeHtml(cursus)}</strong>. Si un point n’est pas clair (rythme, alternance, admission), répondez à cet e-mail — l’équipe Byound vous répond.</p>`,
            cta: { label: "Candidater", href: candidater },
          })
        : cfaDarkEmailTemplate({
            eyebrow: "Byound",
            title: "On vous propose un rendez-vous.",
            body: `<p style="margin:0 0 14px">Bonjour ${firstName},</p><p style="margin:0 0 14px">Sans nouvelle de votre part sur le cursus <strong style="color:#ffffff">${escapeHtml(cursus)}</strong>, nous vous proposons un échange de 20 minutes pour répondre à vos questions et voir si le parcours vous correspond.</p><p style="margin:0">Répondez à cet e-mail pour convenir d’un créneau, ou candidatez directement.</p>`,
            cta: { label: "Candidater", href: candidater },
          });

    const sent = await sendEmail({
      to: person.email,
      subject:
        wave === "j1"
          ? `Avez-vous des questions sur ${cursus} ?`
          : `Un rendez-vous pour parler de ${cursus}`,
      html,
      from: EDGE_COCKPIT_FROM,
      skipBcc: true,
    });
    if (!sent.success) {
      skipped += 1;
      continue;
    }
    await recordCfaTouch(db, {
      personId: person.id,
      type: "follow_up",
      detail: wave === "j1" ? J1_DETAIL : J3_DETAIL,
    });
    if (wave === "j1") sentJ1 += 1;
    else sentJ3 += 1;
  }

  return { ok: true as const, sentJ1, sentJ3, skipped, scanned: rows.length };
}
