import type { SupabaseClient } from "@supabase/supabase-js";

import { getCfaSpecializationLabel } from "@/lib/cfa-applications";
import { cfaEmailTemplate } from "@/lib/cfa-emails";
import { fetchProgramPdfBuffer } from "@/lib/cfa/fetch-program-pdf";
import { cfaCandidaterPublicUrl, cfaPlaquetteUrl } from "@/lib/cfa/program-urls";
import { recordCfaTouch } from "@/lib/cfa/upsert-cfa-person";
import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import { sendEmail } from "@/lib/email/resend-client";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function sendCfaProgramBrochureEmail(
  db: SupabaseClient,
  input: { personId: string; email: string; firstName: string; specialization: string },
): Promise<boolean> {
  const pdf = await fetchProgramPdfBuffer(db, input.specialization);
  if (!pdf) return false;

  const cursus = getCfaSpecializationLabel(input.specialization);
  const plaquetteUrl = cfaPlaquetteUrl(input.specialization);
  const candidaterUrl = cfaCandidaterPublicUrl(input.specialization);
  const sent = await sendEmail({
    to: input.email,
    subject: `Votre plaquette ${cursus}`,
    from: EDGE_COCKPIT_FROM,
    skipBcc: true,
    html: cfaEmailTemplate({
      eyebrow: "Cursus",
      title: `Votre plaquette ${cursus}.`,
      body: `<p>Bonjour ${escapeHtml(input.firstName)},</p><p>Vous trouverez la plaquette du cursus ${escapeHtml(cursus)} en pièce jointe. Vous pouvez aussi la relire ici : <a href="${escapeHtml(plaquetteUrl)}">télécharger le programme</a>.</p><p>Prêt·e à avancer ? Candidatez en quelques minutes.</p>`,
      cta: { label: "Candidater", href: candidaterUrl },
    }),
    attachments: [{ filename: pdf.filename, content: pdf.buffer }],
  });
  if (!sent.success) return false;
  await recordCfaTouch(db, {
    personId: input.personId,
    type: "email_sent",
    detail: `Plaquette ${cursus}`,
    proofUrl: plaquetteUrl,
  });
  await recordCfaTouch(db, {
    personId: input.personId,
    type: "brochure_download",
    detail: `Envoi plaquette ${cursus}`,
    proofUrl: plaquetteUrl,
  });
  return true;
}
