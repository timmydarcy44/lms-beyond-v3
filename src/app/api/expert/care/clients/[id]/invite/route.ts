import { createHash, randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { sendEmail } from "@/lib/email/resend-client";
import { publicAppUrl } from "@/lib/env";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import { CARE_SQL_HINT, missingRelation, requireCareExpert } from "@/lib/expert/care-auth";
import { buildCareEmail } from "@/lib/expert/care-email";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireCareExpert();
  if (!gate.ok) return gate.response;
  const id = (await params).id?.trim();
  if (!id) return NextResponse.json({ error: "Membre requis" }, { status: 400 });
  const { data: client, error } = await gate.db
    .from("expert_care_clients")
    .select("id,first_name,email")
    .eq("id", id)
    .eq("expert_id", gate.expertId)
    .maybeSingle();
  if (error) return NextResponse.json({ error: missingRelation(error) ? CARE_SQL_HINT : error.message }, { status: 500 });
  if (!client) return NextResponse.json({ error: "Membre introuvable" }, { status: 404 });

  const token = randomBytes(24).toString("base64url");
  const hash = createHash("sha256").update(token).digest("hex");
  const sentAt = new Date().toISOString();
  const patched = await gate.db
    .from("expert_care_clients")
    .update({ space_invite_token_hash: hash, space_invite_sent_at: sentAt, space_invite_used_at: null })
    .eq("id", id)
    .eq("expert_id", gate.expertId);
  if (patched.error) {
    return NextResponse.json({ error: missingRelation(patched.error) ? CARE_SQL_HINT : patched.error.message }, { status: 500 });
  }

  const origin = BYOUND_PUBLIC_ORIGIN || publicAppUrl();
  const link = `${origin}/care/rejoindre?token=${encodeURIComponent(token)}`;
  const first = String(client.first_name ?? "").trim();
  const mailed = await sendEmail({
    to: String(client.email),
    subject: "Votre espace patient Byound Care",
    html: buildCareEmail({
      greeting: first ? `Bonjour ${first},` : "Bonjour,",
      title: "Créez votre espace patient",
      bodyHtml:
        "<p style=\"margin:0 0 12px;\">Votre praticien vous invite à créer un espace pour consulter vos rendez-vous, tests et documents, en toute confidentialité.</p><p style=\"margin:0;\">Ce lien est personnel et à usage unique.</p>",
      ctaLabel: "Créer mon espace",
      ctaUrl: link,
    }),
  });
  return NextResponse.json({
    ok: true,
    emailed: mailed.success,
    emailError: mailed.success ? null : mailed.error,
    invitedAt: sentAt,
  });
}
