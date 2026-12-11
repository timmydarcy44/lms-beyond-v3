import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AccountSurMesurePresentation } from "@/components/control/account-surmesure-presentation";
import { SurMesureShell } from "@/components/control/account-surmesure-shell";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { loadAccountDetail } from "@/lib/control/load";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { listQuotesForInvoice } from "@/lib/billing/quotes-to-invoice";
import {
  mergeRequestCollaborators,
  parseNotedParticipants,
  parsePreferredDateIso,
  type RequestCollaborator,
} from "@/lib/formation-dossier/preferred-date";
import { isIncomingCourseRequest } from "@/lib/training-courses/proposal-pipeline";
import { SURMESURE_SELECT, SURMESURE_SELECT_CORE } from "@/lib/training-courses/surmesure";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";

export const dynamic = "force-dynamic";

export default async function SurMesureDetailPage({
  params,
}: {
  params: Promise<{ id: string; courseId: string }>;
}) {
  const { id, courseId } = await params;
  if (!(await isSuperAdmin())) notFound();

  const detail = await loadAccountDetail(id);
  if (!detail.account) notFound();

  const service = getServiceRoleClient();
  if (!service) notFound();

  let loaded = await service
    .from("training_courses")
    .select(SURMESURE_SELECT)
    .eq("id", courseId)
    .eq("organization_id", id)
    .eq("source", "surmesure")
    .maybeSingle();

  if (loaded.error && /proposed_at|proposal_status/i.test(loaded.error.message)) {
    loaded = await service
      .from("training_courses")
      .select(SURMESURE_SELECT_CORE)
      .eq("id", courseId)
      .eq("organization_id", id)
      .eq("source", "surmesure")
      .maybeSingle();
  }

  const { data, error } = loaded;
  if (error || !data) notFound();

  const admin = detail.members.find((m) => m.role === "admin" && m.email.includes("@"));

  const dossiers = await service
    .from("formation_dossiers")
    .select("id, source, notes")
    .eq("organization_id", id)
    .eq("training_course_id", courseId)
    .order("created_at", { ascending: false })
    .limit(8);
  const dossierRows = dossiers.error ? [] : (dossiers.data ?? []);
  const incoming = dossierRows.some((row) =>
    isIncomingCourseRequest({
      dossierSource: String(row.source ?? ""),
      dossierNotes: String(row.notes ?? ""),
      longDescription: String((data as SurMesureCourse).long_description ?? ""),
    }),
  ) || isIncomingCourseRequest({
    longDescription: String((data as SurMesureCourse).long_description ?? ""),
  });
  const quotes = await listQuotesForInvoice(service, id, courseId);
  const preferredDate =
    parsePreferredDateIso((data as SurMesureCourse).long_description) ||
    parsePreferredDateIso(dossierRows.map((row) => String(row.notes ?? "")).join("\n"));

  const notesBlob = [
    String((data as SurMesureCourse).long_description ?? ""),
    ...dossierRows.map((row) => String(row.notes ?? "")),
  ].join("\n");
  let requestCollaborators: RequestCollaborator[] = parseNotedParticipants(notesBlob);
  const firstDossierId = dossierRows[0] ? String(dossierRows[0].id) : "";
  if (firstDossierId) {
    const parts = await service
      .from("formation_participants")
      .select("profile_id, job_title")
      .eq("dossier_id", firstDossierId);
    const profileIds = [...new Set((parts.data ?? []).map((row) => String(row.profile_id ?? "")).filter(Boolean))];
    if (profileIds.length) {
      const profiles = await service
        .from("profiles")
        .select("id, email, reference_email, first_name, last_name, full_name")
        .in("id", profileIds);
      const jobByProfile = new Map(
        (parts.data ?? []).map((row) => [String(row.profile_id), row.job_title ? String(row.job_title) : null]),
      );
      const fromDossier: RequestCollaborator[] = (profiles.data ?? []).map((row) => {
        const email =
          String(row.reference_email ?? "").trim().toLowerCase() ||
          String(row.email ?? "").trim().toLowerCase() ||
          null;
        const name =
          String(row.full_name ?? "").trim() ||
          [row.first_name, row.last_name].filter(Boolean).join(" ").trim() ||
          email ||
          "Collaborateur";
        return {
          name,
          email: email && email.includes("@") ? email : null,
          jobTitle: jobByProfile.get(String(row.id)) ?? null,
        };
      });
      requestCollaborators = mergeRequestCollaborators(fromDossier, requestCollaborators);
    }
  }
  const initialParticipantEmails = requestCollaborators
    .map((person) => person.email)
    .filter((email): email is string => Boolean(email?.includes("@")));

  return (
    <SurMesureShell orgId={id} orgName={detail.account.name} crumb={data.title}>
      <Suspense fallback={<p className="text-sm text-[#8F98B8]">Chargement…</p>}>
        <AccountSurMesurePresentation
          organizationId={id}
          organizationName={detail.account.name}
          initialCourse={data as SurMesureCourse}
          initialQuotes={quotes}
          pipelineKind={incoming ? "incoming" : "cocreate"}
          linkedDossierId={dossierRows[0] ? String(dossierRows[0].id) : null}
          initialParticipantEmails={initialParticipantEmails}
          preferredDate={preferredDate}
          requestCollaborators={requestCollaborators}
          people={detail.people.map((p) => ({
            userId: p.userId,
            name: p.name,
            email: p.email,
            invited: p.invited,
          }))}
          contactEmail={admin?.email ?? null}
          contactName={admin?.name ?? null}
          orgAddress={{
            addressLine: detail.account.addressLine,
            addressZip: detail.account.addressZip,
            addressCity: detail.account.addressCity,
            siret: detail.account.siret,
          }}
          activity={detail.activity as Array<{ action?: string; created_at?: string; payload?: Record<string, unknown> | null }>}
        />
      </Suspense>
    </SurMesureShell>
  );
}
