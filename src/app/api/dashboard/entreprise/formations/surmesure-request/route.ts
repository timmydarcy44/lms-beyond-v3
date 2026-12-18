import { NextRequest, NextResponse } from "next/server";
import { EDGE_COCKPIT_FROM } from "@/lib/email/edge-cockpit-from";
import { sendEmail } from "@/lib/email/resend-client";
import { buildEdgeEmailShell, escapeEdgeEmailHtml } from "@/lib/emails/edge-email-shell";
import { resolveEntrepriseOverviewAccess } from "@/lib/entreprise/overview-route";
import {
  attachEmployeesToDossier,
  employeeDevisLabel,
  type DossierEmployee,
} from "@/lib/formation-dossier/attach-employees";
import { SURMESURE_REQUEST_MARK } from "@/lib/formation-dossier/constants";
import { isIsoDate, preferredDateNote } from "@/lib/formation-dossier/preferred-date";
import { createId } from "@/lib/training-courses/cms-types";
import { normalizeAiProgramStructure } from "@/lib/training-courses/normalize-ai-program";
import { SURMESURE_SELECT, SURMESURE_SELECT_CORE, slugifySurMesure } from "@/lib/training-courses/surmesure";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const CONTACT_TO = "contact@byound.fr";
const CONTACT_BCC = "timmydarcy44@gmail.com";

function asList(value: unknown, max: number) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item ?? "").replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, max);
}

function clip(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

function formatProgramPlain(sections: ReturnType<typeof normalizeAiProgramStructure>) {
  return sections
    .map((section) => {
      const chapters = section.chapters
        .map((chapter) => {
          const subs = chapter.subchapters.map((sub) => `    · ${sub.title}`).join("\n");
          return `  • ${chapter.title}${subs ? `\n${subs}` : ""}`;
        })
        .join("\n");
      const desc = section.description ? `\n  ${section.description}` : "";
      return `${section.title}${desc}${chapters ? `\n${chapters}` : ""}`;
    })
    .join("\n\n");
}

function row(label: string, value: string) {
  return `<tr>
    <td style="padding:8px 0;font-size:13px;color:#8A8A8A;vertical-align:top;width:160px;">${escapeEdgeEmailHtml(label)}</td>
    <td style="padding:8px 0;font-size:15px;color:#111111;font-weight:500;">${escapeEdgeEmailHtml(value).replace(/\n/g, "<br/>")}</td>
  </tr>`;
}

export async function POST(request: NextRequest) {
  const access = await resolveEntrepriseOverviewAccess();
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if ("superAdminPreview" in access && access.superAdminPreview) {
    return NextResponse.json({ error: "Organisation requise" }, { status: 400 });
  }
  if ("configurationRequired" in access && access.configurationRequired) {
    return NextResponse.json({ error: "Organisation non configurée" }, { status: 400 });
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const title = clip(body.title, 160);
  const shortDescription = clip(body.short_description, 500);
  const duration = clip(body.duration, 80) || "2 jours";
  const level = clip(body.level, 80);
  const domain = clip(body.domain, 80);
  const brief = clip(body.brief, 4000);
  const specificNeeds = clip(body.specific_needs, 2000);
  const prerequisites = asList(body.prerequisites, 12);
  const skills = asList(body.skills, 12);
  const audience = asList(body.audience, 12);
  const formats = asList(body.formats, 6);
  const requestKind = clip(body.request_kind, 40);
  const moduleIds = [
    ...new Set(
      (Array.isArray(body.module_ids) ? body.module_ids : []).map((id) => String(id ?? "").trim()).filter(Boolean),
    ),
  ].slice(0, 24);
  let program = normalizeAiProgramStructure(body.program).slice(0, 24);
  let objectives = asList(body.objectives, 12);
  const rawParticipantIds = Array.isArray(body.participant_ids) ? body.participant_ids : [];
  const participantIds = [
    ...new Set(
      rawParticipantIds
        .map((id) => String(id ?? "").trim())
        .filter((id) => id && !id.startsWith("demo-") && !id.startsWith("demo_")),
    ),
  ].slice(0, 80);
  const preferredDateRaw = clip(body.preferred_date, 10);
  const preferredDate = isIsoDate(preferredDateRaw) ? preferredDateRaw : "";

  if (title.length < 3) {
    return NextResponse.json({ error: "Indiquez le nom de la formation." }, { status: 400 });
  }

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  let moduleTitles: string[] = [];
  if (moduleIds.length) {
    const { data: moduleRows, error: moduleError } = await service
      .from("training_courses")
      .select("id, title, short_description, objectives, program_structure, source")
      .in("id", moduleIds)
      .eq("source", "module");
    if (moduleError) {
      return NextResponse.json({ error: moduleError.message }, { status: 500 });
    }
    const byId = new Map((moduleRows ?? []).map((row) => [String(row.id), row]));
    const ordered = moduleIds.map((id) => byId.get(id)).filter(Boolean);
    if (ordered.length !== moduleIds.length) {
      return NextResponse.json({ error: "Un ou plusieurs modules sont introuvables." }, { status: 400 });
    }
    moduleTitles = ordered.map((row) => String(row?.title ?? "").trim()).filter(Boolean);
    if (!program.length) {
      program = ordered.map((row) => {
        const inner = normalizeAiProgramStructure(row?.program_structure).slice(0, 8);
        const chapters = inner.flatMap((section) =>
          section.chapters.length
            ? section.chapters
            : [{ id: createId(), title: section.title, subchapters: [] }],
        );
        return {
          id: createId(),
          title: String(row?.title ?? "Module"),
          description: String(row?.short_description ?? "").trim(),
          chapters,
        };
      });
    }
    if (!objectives.length) {
      objectives = [
        ...new Set(
          ordered.flatMap((row) =>
            Array.isArray(row?.objectives) ? row.objectives.map((item) => String(item ?? "").trim()) : [],
          ),
        ),
      ]
        .filter(Boolean)
        .slice(0, 12);
    }
  }

  if (!objectives.length) {
    return NextResponse.json({ error: "Ajoutez au moins un objectif pédagogique." }, { status: 400 });
  }

  const estimateRaw = body.estimate && typeof body.estimate === "object" ? (body.estimate as Record<string, unknown>) : null;
  const estimateSnapshot = estimateRaw
    ? JSON.stringify(
        {
          computed_at: clip(estimateRaw.computed_at, 40),
          total_ht: estimateRaw.total_ht ?? null,
          per_participant: estimateRaw.per_participant ?? null,
          all_quote: Boolean(estimateRaw.all_quote),
          has_quote_items: Boolean(estimateRaw.has_quote_items),
          participant_count: estimateRaw.participant_count ?? null,
          modules: Array.isArray(estimateRaw.modules) ? estimateRaw.modules.slice(0, 24) : [],
        },
        null,
        2,
      ).slice(0, 8000)
    : "";

  const { data: org } = await service
    .from("organizations")
    .select("name, siret")
    .eq("id", access.organizationId)
    .maybeSingle();
  const companyName = String(org?.name ?? "").trim() || "Entreprise Byound";
  const viewerLabel = [access.viewer.prenom, access.viewer.nom].filter(Boolean).join(" ").trim();
  const contactEmail = String(access.viewer.email ?? "").trim().toLowerCase();
  const contactName = viewerLabel || contactEmail || "Demandeur entreprise";

  const payload: Record<string, unknown> = {
    slug: slugifySurMesure(title, access.organizationId),
    title,
    short_description: shortDescription || null,
    long_description: [
      preferredDate ? preferredDateNote(preferredDate) : null,
      brief ? `Demande entreprise :\n${brief}` : null,
      shortDescription,
    ]
      .filter(Boolean)
      .join("\n\n") || null,
    domain: domain || null,
    duration,
    level: level || null,
    formats: formats.length ? formats : ["Sur mesure"],
    objectives,
    skills,
    prerequisites: prerequisites.join("\n") || null,
    audience,
    specific_needs: specificNeeds || null,
    intra_price: null,
    inter_price: null,
    max_intra_participants: 12,
    badge_name: null,
    program_structure: program,
    instructors: [],
    sessions: [],
    organization_id: access.organizationId,
    source: "surmesure",
    is_active: false,
    proposal_status: "draft",
    proposed_at: null,
    updated_at: new Date().toISOString(),
  };

  let inserted = await service.from("training_courses").insert(payload).select(SURMESURE_SELECT).maybeSingle();
  if (inserted.error && /proposed_at|proposal_status/i.test(inserted.error.message)) {
    const fallback = { ...payload };
    delete fallback.proposal_status;
    delete fallback.proposed_at;
    inserted = await service.from("training_courses").insert(fallback).select(SURMESURE_SELECT_CORE).maybeSingle();
  }
  if (inserted.error || !inserted.data) {
    return NextResponse.json(
      { error: inserted.error?.message || "Enregistrement de la demande impossible." },
      { status: 500 },
    );
  }

  const courseId = String(inserted.data.id);

  let selectedEmployees: DossierEmployee[] = [];
  if (participantIds.length) {
    const { data: employees, error: empErr } = await service
      .from("employees")
      .select("id, first_name, last_name, email, job_title")
      .eq("company_id", access.organizationId)
      .in("id", participantIds);
    if (empErr) {
      return NextResponse.json({ error: empErr.message }, { status: 400 });
    }
    selectedEmployees = (employees ?? []) as DossierEmployee[];
  }

  const ficheLines = [
    `Durée : ${duration}`,
    level ? `Niveau : ${level}` : null,
    domain ? `Domaine : ${domain}` : null,
    objectives.length ? `Objectifs :\n${objectives.map((item) => `- ${item}`).join("\n")}` : null,
    prerequisites.length ? `Prérequis :\n${prerequisites.map((item) => `- ${item}`).join("\n")}` : null,
    skills.length ? `Compétences :\n${skills.map((item) => `- ${item}`).join("\n")}` : null,
    audience.length ? `Public :\n${audience.map((item) => `- ${item}`).join("\n")}` : null,
    specificNeeds ? `Besoins spécifiques : ${specificNeeds}` : null,
    brief ? `Brief : ${brief}` : null,
    moduleTitles.length ? `Modules (${moduleTitles.length}) :\n${moduleTitles.map((item) => `- ${item}`).join("\n")}` : null,
    program.length ? `Programme proposé :\n${formatProgramPlain(program)}` : null,
    selectedEmployees.length
      ? `Participants (${selectedEmployees.length}) :\n${selectedEmployees
          .map((emp) => `- ${employeeDevisLabel(emp)}`)
          .join("\n")}`
      : null,
    preferredDate ? preferredDateNote(preferredDate) : null,
    estimateSnapshot ? `Estimation (snapshot) :\n${estimateSnapshot}` : null,
  ].filter(Boolean);

  let dossierId: string | null = null;
  try {
    const { createFormationDossier } = await import("@/lib/formation-dossier/create-dossier");
    const dossier = await createFormationDossier(service, {
      organizationId: access.organizationId,
      source: "surmesure_request",
      trainingCourseId: courseId,
      courseTitle: title,
      contactName,
      contactEmail: contactEmail || null,
      notes: [
        SURMESURE_REQUEST_MARK,
        requestKind === "parcours_modules"
          ? "Demande : parcours assemblé à partir de modules Byound (pas d’assignation LMS par l’entreprise)."
          : "Demande sur-mesure rédigée par l’entreprise (hors catalogue).",
        ...ficheLines,
        estimateSnapshot ? `ESTIMATE_SNAPSHOT\n${estimateSnapshot}` : null,
      ]
        .filter(Boolean)
        .join("\n\n"),
      createdBy: access.userId ?? null,
      ownerUserId: access.userId ?? null,
    });
    dossierId = dossier.id;
    if (selectedEmployees.length) {
      await attachEmployeesToDossier(service, {
        dossierId: dossier.id,
        organizationId: access.organizationId,
        employees: selectedEmployees,
      });
    }
  } catch (err) {
    console.warn("[entreprise/surmesure-request] dossier:", err instanceof Error ? err.message : err);
  }

  const html = buildEdgeEmailShell({
    title: "Demande de formation Sur-mesure (fiche entreprise)",
    preheader: `${companyName} — ${title}`,
    bodyHtml: `
      <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#4A4A4A;">
        L’entreprise a rédigé sa formation Sur-mesure et en fait la demande à Byound. Ce n’est pas une formation publiée : à reprendre dans le dossier client.
      </p>
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="text-align:left;">
        ${row("Entreprise", companyName)}
        ${row("Formation", title)}
        ${row("Durée", duration)}
        ${preferredDate ? row("Date souhaitée", preferredDateNote(preferredDate)) : ""}
        ${level ? row("Niveau", level) : ""}
        ${shortDescription ? row("Accroche", shortDescription) : ""}
        ${objectives.length ? row("Objectifs", objectives.map((item) => `• ${item}`).join("\n")) : ""}
        ${prerequisites.length ? row("Prérequis", prerequisites.map((item) => `• ${item}`).join("\n")) : ""}
        ${skills.length ? row("Compétences", skills.map((item) => `• ${item}`).join("\n")) : ""}
        ${audience.length ? row("Public", audience.map((item) => `• ${item}`).join("\n")) : ""}
        ${specificNeeds ? row("Besoins spécifiques", specificNeeds) : ""}
        ${brief ? row("Brief", brief) : ""}
        ${program.length ? row("Programme proposé", formatProgramPlain(program)) : ""}
        ${row("Contact", `${contactName}${contactEmail ? ` · ${contactEmail}` : ""}`)}
        ${
          selectedEmployees.length
            ? row(
                "Participants",
                selectedEmployees.map((emp) => employeeDevisLabel(emp)).join("\n"),
              )
            : ""
        }
        ${row("Org ID", access.organizationId)}
        ${row("Fiche Sur-mesure", courseId)}
        ${dossierId ? row("Dossier", dossierId) : ""}
      </table>`,
    footerNote: "Demande générée depuis /dashboard/entreprise/formations/demander-surmesure",
  });

  const mailed = await sendEmail({
    to: CONTACT_TO,
    bcc: CONTACT_BCC,
    skipBcc: true,
    replyTo: contactEmail.includes("@") ? contactEmail : undefined,
    from: EDGE_COCKPIT_FROM,
    subject: `[Byound Formations · Sur-mesure] ${companyName} — ${title}`,
    html,
    tags: { type: "entreprise-surmesure-designed-request", org_id: access.organizationId },
  });
  if (!mailed.success) {
    console.error("[entreprise/surmesure-request] email:", mailed.error);
  }

  if (contactEmail.includes("@")) {
    await sendEmail({
      to: contactEmail,
      skipBcc: true,
      from: EDGE_COCKPIT_FROM,
      replyTo: CONTACT_TO,
      subject: `Demande bien reçue — ${title}`,
      html: buildEdgeEmailShell({
        title: "Demande bien reçue",
        preheader: `Votre formation — ${title}`,
        bodyHtml: `
          <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#4A4A4A;">Bonjour ${escapeEdgeEmailHtml(contactName)},</p>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#4A4A4A;">
            Nous avons bien reçu votre demande de formation <strong>${escapeEdgeEmailHtml(title)}</strong>.
            Un conseiller Byound revient vers vous avec une proposition et un devis. Ce n’est pas encore une formation publiée.
          </p>`,
        footerNote: "Byound — confirmation de demande sur-mesure",
      }),
      tags: { type: "entreprise-surmesure-designed-ack", org_id: access.organizationId },
    });
  }

  return NextResponse.json({ ok: true, courseId, dossierId, mailed: Boolean(mailed.success) });
}
