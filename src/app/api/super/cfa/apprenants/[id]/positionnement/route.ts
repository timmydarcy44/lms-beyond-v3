import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email/resend-client";
import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import { buildEdgeEmailShell, edgeEmailParagraph, escapeEdgeEmailHtml } from "@/lib/emails/edge-email-shell";
import { resolveCursusPositionnement } from "@/lib/cfa/resolve-cursus-positionnement";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";

function missingTable(message: string | undefined) {
  return /cfa_positionnement_attempts|schema cache|does not exist/i.test(message ?? "");
}

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireSuperAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await context.params;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const app = await db
    .from("cfa_applications")
    .select("id, first_name, last_name, email, profile_id, cerfa_data")
    .eq("id", id)
    .maybeSingle();
  if (!app.data) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });

  const application = app.data as { cerfa_data?: Record<string, unknown> | null };
  const curriculumId = String(application.cerfa_data?._staff_curriculum_id ?? "").trim();
  const resolved = await resolveCursusPositionnement(db, application);
  const attempts = await db
    .from("cfa_positionnement_attempts")
    .select("id, status, answers, questions, sent_at, completed_at, access_token, titre, created_at")
    .eq("application_id", id)
    .order("created_at", { ascending: false });
  const rows = attempts.error && missingTable(attempts.error.message) ? [] : (attempts.data ?? []);
  const completed = rows.some((row) => String((row as { status?: string }).status) === "completed");
  let curriculumName = resolved.ok ? resolved.curriculumName : "";
  if (!curriculumName && curriculumId) {
    const named = await db.from("school_curricula").select("name").eq("id", curriculumId).maybeSingle();
    curriculumName = String((named.data as { name?: string } | null)?.name ?? "");
  }
  const payload = {
    titreLabel: resolved.ok ? resolved.title : "",
    questions: resolved.ok ? resolved.questions : [],
    attempts: rows,
    completed,
    sent: rows.length > 0,
    hasCurriculum: Boolean(curriculumId),
    hasTemplate: resolved.ok,
    curriculumId: resolved.ok ? resolved.curriculumId : curriculumId,
    curriculumName,
    error: attempts.error && missingTable(attempts.error.message)
      ? "Table positionnement absente — appliquer la migration."
      : resolved.ok
        ? undefined
        : resolved.error,
  };
  if (attempts.error && !missingTable(attempts.error.message)) {
    return NextResponse.json({ error: attempts.error.message }, { status: 500 });
  }
  return NextResponse.json(payload);
}

export async function POST(_: Request, context: { params: Promise<{ id: string }> }) {
  const gate = await requireSuperAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await context.params;
  const db = getServiceRoleClient();
  if (!db) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const app = await db
    .from("cfa_applications")
    .select("id, first_name, last_name, email, profile_id, cerfa_data")
    .eq("id", id)
    .maybeSingle();
  const row = app.data as {
    first_name?: string;
    last_name?: string;
    email?: string;
    profile_id?: string | null;
    cerfa_data?: Record<string, unknown> | null;
  } | null;
  if (!row) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
  const email = String(row.email ?? "").trim();
  if (!email) return NextResponse.json({ error: "E-mail manquant" }, { status: 400 });

  const resolved = await resolveCursusPositionnement(db, row);
  if (!resolved.ok) return NextResponse.json({ error: resolved.error }, { status: 400 });

  const token = randomBytes(24).toString("hex");
  const inserted = await db
    .from("cfa_positionnement_attempts")
    .insert({
      application_id: id,
      profile_id: row.profile_id ?? null,
      curriculum_id: resolved.curriculumId,
      titre: resolved.title,
      access_token: token,
      status: "pending",
      questions: resolved.questions,
      sent_at: new Date().toISOString(),
    })
    .select("id")
    .maybeSingle();
  if (inserted.error) {
    if (missingTable(inserted.error.message)) {
      return NextResponse.json({ error: "Migration positionnement non appliquée." }, { status: 503 });
    }
    return NextResponse.json({ error: inserted.error.message }, { status: 500 });
  }

  const url = `${BYOUND_PUBLIC_ORIGIN}/positionnement/${token}`;
  const first = String(row.first_name ?? "bonjour");
  const html = buildEdgeEmailShell({
    title: "Test de positionnement",
    preheader: resolved.title,
    bodyHtml: `${edgeEmailParagraph(`Bonjour ${escapeEdgeEmailHtml(first)},`)}${edgeEmailParagraph(
      `Byound School vous envoie le test de positionnement « ${escapeEdgeEmailHtml(resolved.title)} ». Répondez aux questions sur votre niveau actuel : cela nous aide à adapter le parcours.`,
    )}`,
    cta: { label: "Passer le test", href: url },
  });
  const mail = await sendEmail({
    to: email,
    from: EDGE_COCKPIT_FROM,
    subject: `Test de positionnement — ${resolved.title}`,
    html,
  });
  return NextResponse.json({
    ok: true,
    emailed: mail.success,
    attemptId: inserted.data?.id,
    url,
  });
}
