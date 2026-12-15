import type { SupabaseClient } from "@supabase/supabase-js";
import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import { buildEdgeEmailShell } from "@/lib/emails/edge-email-shell";
import { sendEmail } from "@/lib/email/resend-client";
import { formatEntrepriseOtp } from "@/lib/emails/templates/entreprise-otp";
import { grantUserRole, type AccountRole } from "@/lib/auth/user-roles";
import { publicAppUrl } from "@/lib/env";

const RESEND_GAP_MS = 60 * 1000;
const CODE_TTL_MS = 10 * 60 * 1000;

export type AccessContext =
  | "tuteur_new"
  | "tuteur_existing"
  | "tuteur_notice"
  | "tuteur_login"
  | "apprenant_admitted_new"
  | "apprenant_admitted_existing"
  | "apprenant_login"
  | "application_linked"
  | "candidat";

const CODE_CONTEXTS = new Set<AccessContext>([
  "tuteur_new",
  "tuteur_login",
  "apprenant_admitted_new",
  "apprenant_login",
  "candidat",
]);

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function shell(title: string, body: string, code?: string, cta?: { label: string; href: string }) {
  const block = code
    ? `<p style="margin:28px 0 0;font-size:36px;font-weight:800;letter-spacing:4px;color:#111111;">${escapeHtml(formatEntrepriseOtp(code))}</p><p style="margin:8px 0 0;color:#5C6370;">Valable 10 minutes.</p>`
    : "";
  return buildEdgeEmailShell({ title, bodyHtml: `${body}${block}`, cta });
}

function admittedNextStepsHtml(firstName: string) {
  const hello = escapeHtml(firstName || "vous");
  return `<p>Bonjour ${hello},</p><p>Félicitations : vous êtes admis chez Byound.</p><p style="margin:16px 0 0;">Pour finaliser votre inscription, complétez les éléments manquants (état civil, adresse, numéro de sécurité sociale) puis déposez :</p><ul style="padding-left:20px;line-height:1.8;margin:12px 0 0;"><li>votre pièce d’identité ;</li><li>votre attestation de droits à la Sécurité sociale ou votre carte Vitale ;</li><li>votre relevé de notes, votre attestation de réussite ou votre dernier diplôme.</li></ul>`;
}

export function cfaAccessEmailCopy(input: {
  context: AccessContext;
  firstName: string;
  learnerName: string;
  companyName: string;
  cfaName: string;
  code?: string;
  accessUrl?: string;
}) {
  const learner = escapeHtml(input.learnerName || "cet alternant");
  const company = escapeHtml(input.companyName || "son entreprise");
  const cfa = escapeHtml(input.cfaName);
  if (input.context === "tuteur_new") {
    return {
      subject: `${input.cfaName} vous a désigné tuteur`,
      html: shell(
        "Votre espace tuteur",
        `<p>${cfa} vous a désigné tuteur de ${learner} chez ${company}.</p>`,
        input.code,
      ),
    };
  }
  if (input.context === "tuteur_notice") {
    const namedLearner = input.learnerName.trim();
    const designation = namedLearner
      ? `${cfa} vous a désigné tuteur de ${escapeHtml(namedLearner)} chez ${company}.`
      : `${cfa} vous a désigné tuteur chez ${company}.`;
    return {
      subject: `${input.cfaName} vous a désigné tuteur`,
      html: shell(
        "Vous êtes tuteur",
        `<p>${designation}</p><p style="margin:8px 0 0;color:#5C6370;">La page demande votre adresse e-mail, puis « Envoyer un code ». Le code ouvre l'espace tuteur.</p>`,
        undefined,
        { label: "Indiquer mon e-mail", href: input.accessUrl || "https://www.byound.fr/tuteur/connexion" },
      ),
    };
  }
  if (input.context === "tuteur_login") {
    return {
      subject: "Votre code pour l'espace tuteur",
      html: shell(
        "Votre code",
        "<p>Utilisez ce code pour ouvrir votre espace tuteur.</p>",
        input.code,
        input.accessUrl ? { label: "Ouvrir mon espace tuteur", href: input.accessUrl } : undefined,
      ),
    };
  }
  if (input.context === "tuteur_existing") {
    return {
      subject: `${input.learnerName} vous est confié`,
      html: shell("Nouvel alternant", `<p>${learner} vous est confié chez ${company}.</p>`),
    };
  }
  if (input.context === "apprenant_admitted_new") {
    return {
      subject: "Félicitations — vous êtes admis chez Byound",
      html: shell(
        "Félicitations, vous êtes admis.",
        `${admittedNextStepsHtml(input.firstName)}<p style="margin:16px 0 0;color:#5C6370;">Entrez ce code sur la page de connexion, définissez votre mot de passe, puis finalisez votre dossier.</p>`,
        input.code,
        { label: "Finaliser mon inscription", href: input.accessUrl || "https://www.byound.fr/apprenant/connexion" },
      ),
    };
  }
  if (input.context === "apprenant_login") {
    return {
      subject: "Votre code pour l’espace apprenant Byound",
      html: shell(
        "Votre code",
        `<p>Bonjour ${escapeHtml(input.firstName)}, utilisez ce code pour ouvrir votre espace apprenant.</p>`,
        input.code,
        { label: "Accéder à mon espace", href: input.accessUrl || "https://www.byound.fr/apprenant/connexion" },
      ),
    };
  }
  if (input.context === "candidat") {
    return {
      subject: "Votre code pour créer votre espace Byound",
      html: shell(
        "Votre code",
        `<p>Bonjour ${escapeHtml(input.firstName)}, utilisez ce code pour ouvrir votre espace et poursuivre votre candidature.</p>`,
        input.code,
        input.accessUrl ? { label: "Entrer mon code", href: input.accessUrl } : undefined,
      ),
    };
  }
  if (input.context === "apprenant_admitted_existing") {
    return {
      subject: "Félicitations — vous êtes admis chez Byound",
      html: shell(
        "Félicitations, vous êtes admis.",
        `${admittedNextStepsHtml(input.firstName)}<p style="margin:16px 0 0;color:#5C6370;">Connectez-vous à votre espace pour terminer ces étapes.</p>`,
        undefined,
        { label: "Finaliser mon inscription", href: input.accessUrl || "https://www.byound.fr/dashboard/apprenant" },
      ),
    };
  }
  return {
    subject: "Votre candidature est rattachée à votre compte Byound",
    html: shell(
      "Candidature rattachée",
      `<p>Votre candidature est rattachée à votre compte Byound.</p>`,
      undefined,
      { label: "Ouvrir mon espace", href: input.accessUrl || "https://www.byound.fr/dashboard/apprenant" },
    ),
  };
}

async function ensureAuthUser(
  db: SupabaseClient,
  input: { email: string; firstName: string; lastName: string; role: AccountRole },
): Promise<string | null> {
  const created = await db.auth.admin.createUser({
    email: input.email,
    email_confirm: false,
    user_metadata: {
      first_name: input.firstName,
      last_name: input.lastName,
      full_name: `${input.firstName} ${input.lastName}`.trim(),
      role_type: input.role,
      account_type: input.role,
      needs_password_setup: true,
    },
  });
  const id = created.data.user?.id ?? null;
  if (id) {
    await grantUserRole(db, id, input.role);
    return id;
  }
  const message = created.error?.message ?? "";
  if (!message.toLowerCase().includes("already") && (created.error as { code?: string } | null)?.code !== "email_exists") {
    console.error("[access-code] createUser", message);
    return null;
  }
  const profile = await db.from("profiles").select("id").ilike("email", input.email).maybeSingle();
  const existingId = String((profile.data as { id?: string } | null)?.id ?? "");
  if (existingId) await grantUserRole(db, existingId, input.role);
  return existingId || null;
}

export async function sendAccessCode(
  db: SupabaseClient,
  input: {
    email: string;
    role: AccountRole;
    context: AccessContext;
    firstName: string;
    lastName: string;
    learnerName?: string;
    companyName?: string;
    cfaName?: string;
    offerSlug?: string;
    accessUrl?: string;
  },
): Promise<{ ok: true; digits?: number } | { ok: false; error: string; retryAfter?: number }> {
  const email = input.email.trim().toLowerCase();
  const needsCode = CODE_CONTEXTS.has(input.context);
  let code: string | undefined;

  if (needsCode) {
    const open = await db
      .from("signup_requests")
      .select("id, last_sent_at")
      .eq("email", email)
      .is("verified_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const last = (open.data as { last_sent_at?: string | null } | null)?.last_sent_at ?? null;
    if (last) {
      const wait = RESEND_GAP_MS - (Date.now() - new Date(last).getTime());
      if (wait > 0) return { ok: false, error: "Patientez avant de renvoyer un code.", retryAfter: Math.ceil(wait / 1000) };
    }
    await ensureAuthUser(db, { email, firstName: input.firstName, lastName: input.lastName, role: input.role });
    const link = await db.auth.admin.generateLink({
      type: "magiclink",
      email,
      options: { redirectTo: `${publicAppUrl()}${input.role === "tuteur" ? "/dashboard/tuteur" : "/dashboard/apprenant"}` },
    });
    code = link.data?.properties?.email_otp?.trim();
    if (link.error || !code) return { ok: false, error: "Le code n'a pas pu être préparé." };
    const now = new Date().toISOString();
    const payload = {
      email,
      first_name: input.firstName,
      last_name: input.lastName,
      company: input.context.startsWith("tuteur")
        ? "context:tuteur"
        : input.context === "candidat"
          ? `context:candidat:${String(input.offerSlug ?? "").replace(/[^a-z0-9-]/gi, "").slice(0, 80)}`
          : "context:apprenant",
      expires_at: new Date(Date.now() + CODE_TTL_MS).toISOString(),
      last_sent_at: now,
      otp_type: link.data.properties?.verification_type === "signup" ? "signup" : "magiclink",
      mode: "login" as const,
      user_id: link.data.user?.id ?? null,
      attempts: 0,
      locked_until: null,
    };
    const row = open.data as { id?: string } | null;
    const write = row?.id
      ? await db.from("signup_requests").update(payload).eq("id", row.id)
      : await db.from("signup_requests").insert(payload);
    if (write.error) return { ok: false, error: "Le code n'a pas pu être enregistré." };
  } else if (input.context !== "application_linked" && input.context !== "tuteur_notice") {
    const profile = await db.from("profiles").select("id").ilike("email", email).maybeSingle();
    const existingId = String((profile.data as { id?: string } | null)?.id ?? "");
    if (existingId) await grantUserRole(db, existingId, input.role);
  }

  const learnerAccessUrl = `${publicAppUrl()}/apprenant/connexion?email=${encodeURIComponent(email)}`;
  const tutorAccessUrl = `${publicAppUrl()}/tuteur/connexion?email=${encodeURIComponent(email)}`;
  const accessUrl =
    input.accessUrl?.trim() ||
    (input.context === "tuteur_notice" || input.context === "tuteur_login" || input.context === "tuteur_new"
      ? tutorAccessUrl
      : input.context === "apprenant_admitted_existing" || input.context === "application_linked"
        ? `${publicAppUrl()}/dashboard/apprenant`
        : learnerAccessUrl);

  const copy = cfaAccessEmailCopy({
    context: input.context,
    firstName: input.firstName,
    learnerName: input.context === "tuteur_notice"
      ? (input.learnerName?.trim() ?? "")
      : (input.learnerName || `${input.firstName} ${input.lastName}`.trim()),
    companyName: input.companyName || "",
    cfaName: input.cfaName || "Byound",
    code,
    accessUrl,
  });
  const sent = await sendEmail({ to: email, subject: copy.subject, html: copy.html, from: EDGE_COCKPIT_FROM, skipBcc: true });
  if (!sent.success) return { ok: false, error: "L'email n'a pas pu être envoyé." };
  return { ok: true, digits: code ? code.replace(/\D/g, "").length || 8 : undefined };
}
