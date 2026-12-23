import { sendEmail } from "@/lib/email/resend-client";
import { getCollaboratorTestEmail } from "@/lib/emails/templates/collaborator-mail";
import {
  getEnterpriseShareConsent,
  isTestSharedWithEnterprise,
  type EnterpriseTestKind,
} from "@/lib/entreprise/enterprise-share-consent";
import { getServiceRoleClient } from "@/lib/supabase/server";

const LABELS = {
  disc: "test comportemental",
  idmc: "test IDMC",
  soft_skills: "test soft skills",
} as const;

export type CollaboratorTestKind = keyof typeof LABELS;

export async function notifyCollaboratorTestComplete(params: {
  userId: string;
  email?: string | null;
  test: CollaboratorTestKind;
  /** Si fourni, ne pas relire le consentement (juste après le choix). */
  sharedWithHr?: boolean;
  /** Sans organisation, envoyer tout de suite. Avec organisation, attendre le choix de partage. */
  waitForShareChoice?: boolean;
}) {
  const service = getServiceRoleClient();
  if (!service) return;

  let email = params.email?.trim().toLowerCase() || "";
  let firstName = "";
  let companyName: string | null = null;
  let companyId: string | null = null;

  const byProfile = await service
    .from("employees")
    .select("email, first_name, company_id")
    .eq("profile_id", params.userId)
    .maybeSingle();

  let employee = byProfile.data;
  if (!employee && email) {
    const byEmail = await service
      .from("employees")
      .select("email, first_name, company_id")
      .eq("email", email)
      .maybeSingle();
    employee = byEmail.data;
  }

  if (employee) {
    email = String(employee.email ?? email).trim().toLowerCase();
    firstName = String(employee.first_name ?? "");
    companyId = employee.company_id ? String(employee.company_id) : null;
    if (companyId) {
      const { data: org } = await service
        .from("organizations")
        .select("name")
        .eq("id", companyId)
        .maybeSingle();
      companyName = org?.name ? String(org.name) : null;
    }
  }

  if (!email.includes("@")) return;

  if (params.waitForShareChoice && companyId && params.sharedWithHr === undefined) {
    return;
  }

  let sharedWithHr = params.sharedWithHr;
  if (sharedWithHr === undefined && companyId) {
    const consent = await getEnterpriseShareConsent(service, params.userId, companyId);
    sharedWithHr = isTestSharedWithEnterprise(consent, params.test as EnterpriseTestKind);
  }

  const mail = getCollaboratorTestEmail({
    firstName,
    testLabel: LABELS[params.test],
    companyName,
    sharedWithHr: Boolean(sharedWithHr),
  });
  const sent = await sendEmail({ to: email, subject: mail.subject, html: mail.html });
  if (!sent.success) {
    console.error("[test-complete] resend", email, sent.error);
  }
}
