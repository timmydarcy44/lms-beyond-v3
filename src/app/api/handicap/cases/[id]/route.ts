import { NextRequest, NextResponse } from "next/server";
import { writeDisabilityAccessLog } from "@/lib/handicap/access-log";
import { loadDisabilityCaseDetail } from "@/lib/handicap/case-data";
import { sendConsentRequestEmail } from "@/lib/handicap/consent-mail";
import { signDisabilityConsentToken } from "@/lib/handicap/consent-token";
import { encryptDisabilityNotes } from "@/lib/handicap/notes-crypto";
import { ACCOMPANIMENT_PLAN_LABEL } from "@/lib/handicap/plan-storage";
import { resolveDisabilityCaseId } from "@/lib/handicap/resolve-case";
import {
  buildTrainerShareEmailHtml,
  containsForbiddenDisabilityTerms,
  selectAccommodationsForTrainerShare,
} from "@/lib/handicap/share-trainer-guard";
import { requireDisabilityStaff } from "@/lib/handicap/staff";
import { sendEmail } from "@/lib/email/resend-client";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const STATUSES = new Set(["request", "interview", "plan", "active", "review", "closed"]);
const ACC_CATEGORIES = new Set([
  "evaluations",
  "supports",
  "rythme",
  "locaux",
  "materiel",
  "autre",
]);
const ACTION_OWNERS = new Set(["referent", "trainer", "byound", "company", "partner"]);
const MEETING_MODES = new Set(["visio", "telephone", "presentiel"]);
const PARTNERS = new Set(["agefiph", "cap_emploi", "medecin_travail", "autre"]);
const PARTNER_STATUSES = new Set(["a_contacter", "en_cours", "accorde", "refuse"]);

async function touchCase(service: NonNullable<ReturnType<typeof getServiceRoleClient>>, caseId: string) {
  await service
    .from("disability_cases")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", caseId);
}

export async function GET(_req: NextRequest, ctx: Ctx) {
  const gate = await requireDisabilityStaff();
  if (!gate.ok) return NextResponse.json({ error: "Non autorisé" }, { status: gate.status });

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const { id: rawId } = await ctx.params;
  const caseId = await resolveDisabilityCaseId(service, rawId);
  if (!caseId) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });

  await writeDisabilityAccessLog(service, {
    caseId,
    actorId: gate.userId,
    action: "view_case",
  });

  const detail = await loadDisabilityCaseDetail(service, caseId);
  if (!detail) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });

  return NextResponse.json({
    case: detail,
    isSuperAdmin: await isSuperAdmin(),
  });
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const gate = await requireDisabilityStaff();
  if (!gate.ok) return NextResponse.json({ error: "Non autorisé" }, { status: gate.status });

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const { id: rawId } = await ctx.params;
  const caseId = await resolveDisabilityCaseId(service, rawId);
  if (!caseId) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Corps invalide" }, { status: 400 });

  const action = String(body.action ?? "").trim();

  if (action === "set_status") {
    const status = String(body.status ?? "").trim();
    if (!STATUSES.has(status)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }
    const patch: Record<string, unknown> = {
      status,
      updated_at: new Date().toISOString(),
    };
    if (status === "closed") patch.closed_at = new Date().toISOString();
    else patch.closed_at = null;
    const { error } = await service.from("disability_cases").update(patch).eq("id", caseId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  } else if (action === "request_consent") {
    const detail = await loadDisabilityCaseDetail(service, caseId);
    if (!detail) return NextResponse.json({ error: "Dossier introuvable" }, { status: 404 });
    const to = detail.context.email?.trim();
    if (!to?.includes("@")) {
      return NextResponse.json(
        { error: "Aucun e-mail connu pour cette personne — impossible d'envoyer la demande." },
        { status: 400 },
      );
    }
    const token = await signDisabilityConsentToken(caseId);
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "https://www.byound.fr";
    const consentUrl = `${appUrl}/consentement-handicap?token=${encodeURIComponent(token)}`;
    const referentName = gate.firstName?.trim() || "La référente handicap";
    const sent = await sendConsentRequestEmail({
      to,
      personFirstName: detail.personFirstName,
      referentName,
      consentUrl,
    });
    if (!sent.success) {
      return NextResponse.json(
        { error: sent.error || "Envoi de l'e-mail impossible" },
        { status: 502 },
      );
    }
    // Best-effort : colonne optionnelle si la migration est appliquée.
    const stamp = await service
      .from("disability_cases")
      .update({
        consent_requested_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", caseId);
    if (stamp.error && !/consent_requested_at|schema cache|column/i.test(stamp.error.message)) {
      console.error("[disability] consent_requested_at", stamp.error.message);
    }
    await writeDisabilityAccessLog(service, {
      caseId,
      actorId: gate.userId,
      action: "view_case",
    });
  } else if (action === "set_consent") {
    // Marquage manuel (ex. oral) — le flux principal est request_consent par e-mail.
    const method = String(body.consent_method ?? "oral").trim() || "oral";
    const { error } = await service
      .from("disability_cases")
      .update({
        consent_given_at: new Date().toISOString(),
        consent_method: method,
        updated_at: new Date().toISOString(),
      })
      .eq("id", caseId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  } else if (action === "save_plan") {
    const html = String(body.html ?? "").trim();
    if (!html || html === "<p></p>") {
      return NextResponse.json({ error: "Le plan est vide" }, { status: 400 });
    }
    // Essai colonne dédiée (migration) puis fallback aménagement interne.
    const col = await service
      .from("disability_cases")
      .update({
        accompaniment_plan_html: html,
        updated_at: new Date().toISOString(),
      })
      .eq("id", caseId);
    if (col.error && /accompaniment_plan_html|schema cache|column/i.test(col.error.message)) {
      const { data: existing } = await service
        .from("disability_accommodations")
        .select("id")
        .eq("case_id", caseId)
        .eq("label", ACCOMPANIMENT_PLAN_LABEL)
        .limit(1)
        .maybeSingle();
      if (existing?.id) {
        const { error } = await service
          .from("disability_accommodations")
          .update({ details: html.slice(0, 100_000) })
          .eq("id", existing.id);
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      } else {
        const { error } = await service.from("disability_accommodations").insert({
          case_id: caseId,
          category: "autre",
          label: ACCOMPANIMENT_PLAN_LABEL,
          details: html.slice(0, 100_000),
        });
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      }
      await touchCase(service, caseId);
    } else if (col.error) {
      return NextResponse.json({ error: col.error.message }, { status: 400 });
    }
  } else if (action === "set_rqth_share_consent") {
    const granted = Boolean(body.granted ?? body.confirmed);
    if (granted && !body.confirmed) {
      return NextResponse.json(
        { error: "Confirmation requise : l’alternant a donné son avis pour évoquer la RQTH." },
        { status: 400 },
      );
    }
    const { error } = await service
      .from("disability_cases")
      .update({
        rqth_share_consent_at: granted ? new Date().toISOString() : null,
        rqth_share_consent_by: granted ? gate.userId : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", caseId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  } else if (action === "share_workplace_with_tutor") {
    const { data: accs } = await service
      .from("disability_accommodations")
      .select("id, label, details, category")
      .eq("case_id", caseId);
    const now = new Date().toISOString();
    const workplace = new Set(["locaux", "materiel", "rythme"]);
    for (const row of accs ?? []) {
      if (!workplace.has(String(row.category))) continue;
      const text = `${row.label ?? ""} ${row.details ?? ""}`;
      if (containsForbiddenDisabilityTerms(text) && !body.rqth_ok) continue;
      await service
        .from("disability_accommodations")
        .update({ shared_with_tutor_at: now })
        .eq("id", row.id);
    }
  } else if (action === "set_company_informed") {
    const informed = Boolean(body.company_informed);
    if (informed && !body.confirmed) {
      return NextResponse.json(
        { error: "Confirmation requise : la personne a donné son accord." },
        { status: 400 },
      );
    }
    const { error } = await service
      .from("disability_cases")
      .update({
        company_informed: informed,
        updated_at: new Date().toISOString(),
      })
      .eq("id", caseId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  } else if (action === "add_accommodation") {
    const category = String(body.category ?? "").trim();
    const label = String(body.label ?? "").trim();
    const details = String(body.details ?? "").trim() || null;
    if (!ACC_CATEGORIES.has(category) || !label) {
      return NextResponse.json({ error: "Catégorie et libellé requis" }, { status: 400 });
    }
    const { error } = await service.from("disability_accommodations").insert({
      case_id: caseId,
      category,
      label,
      details,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await touchCase(service, caseId);
  } else if (action === "share_accommodations") {
    if (!body.confirmed) {
      return NextResponse.json({ error: "Confirmation requise avant envoi" }, { status: 400 });
    }
    const includeAutreIds = Array.isArray(body.include_autre_ids)
      ? body.include_autre_ids.map((x) => String(x))
      : [];
    const { data: accs } = await service
      .from("disability_accommodations")
      .select("id, label, details, category")
      .eq("case_id", caseId);
    const rows = (accs ?? []).map((a) => ({
      id: String(a.id),
      label: String(a.label ?? ""),
      details: a.details ? String(a.details) : null,
      category: String(a.category ?? ""),
    }));
    const selected = selectAccommodationsForTrainerShare(rows, { includeAutreIds });
    if (selected.error) {
      return NextResponse.json({ error: selected.error }, { status: 400 });
    }
    const list = selected.ok;
    if (!list.length) {
      return NextResponse.json({ error: "Aucun aménagement à transmettre" }, { status: 400 });
    }

    const now = new Date().toISOString();
    const ids = list.map((a) => a.id);
    const { error: shareErr } = await service
      .from("disability_accommodations")
      .update({ shared_with_trainer_at: now })
      .in("id", ids)
      .eq("case_id", caseId);
    if (shareErr) return NextResponse.json({ error: shareErr.message }, { status: 400 });

    const trainerEmail = String(body.trainer_email ?? "").trim().toLowerCase();
    if (trainerEmail.includes("@")) {
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "https://www.byound.fr";
      await sendEmail({
        to: trainerEmail,
        subject: "Nouveaux aménagements pédagogiques — Byound Handicap",
        html: buildTrainerShareEmailHtml({ items: list, appUrl }),
        skipBcc: true,
      });
    }

    await writeDisabilityAccessLog(service, {
      caseId,
      actorId: gate.userId,
      action: "share_trainer",
    });
    await touchCase(service, caseId);
  } else if (action === "add_action") {
    const label = String(body.label ?? "").trim();
    const owner = String(body.owner ?? "referent").trim();
    const dueDate = body.due_date ? String(body.due_date).slice(0, 10) : null;
    if (!label || !ACTION_OWNERS.has(owner)) {
      return NextResponse.json({ error: "Libellé et responsable requis" }, { status: 400 });
    }
    const { error } = await service.from("disability_actions").insert({
      case_id: caseId,
      label,
      owner,
      due_date: dueDate,
      status: "todo",
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await touchCase(service, caseId);
  } else if (action === "toggle_action") {
    const actionId = String(body.action_id ?? "").trim();
    if (!actionId) return NextResponse.json({ error: "action_id requis" }, { status: 400 });
    const { data: row } = await service
      .from("disability_actions")
      .select("id, status")
      .eq("id", actionId)
      .eq("case_id", caseId)
      .maybeSingle();
    if (!row) return NextResponse.json({ error: "Action introuvable" }, { status: 404 });
    const done = row.status !== "done";
    const { error } = await service
      .from("disability_actions")
      .update({
        status: done ? "done" : "todo",
        done_at: done ? new Date().toISOString() : null,
      })
      .eq("id", actionId)
      .eq("case_id", caseId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await touchCase(service, caseId);
  } else if (action === "add_meeting") {
    const scheduledAt = body.scheduled_at ? String(body.scheduled_at) : null;
    const modeRaw = body.mode ? String(body.mode).trim() : null;
    const mode = modeRaw && MEETING_MODES.has(modeRaw) ? modeRaw : null;
    const defaultTitle = scheduledAt
      ? `Entretien du ${new Date(scheduledAt).toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })}`
      : "Entretien";
    const title = String(body.title ?? "").trim() || defaultTitle;
    const { error } = await service.from("disability_meetings").insert({
      case_id: caseId,
      title,
      scheduled_at: scheduledAt,
      mode,
      status: "open",
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await touchCase(service, caseId);
  } else if (action === "update_meeting") {
    const meetingId = String(body.meeting_id ?? "").trim();
    if (!meetingId) return NextResponse.json({ error: "meeting_id requis" }, { status: 400 });
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.title != null) patch.title = String(body.title).trim() || "Entretien";
    if (body.scheduled_at != null) patch.scheduled_at = String(body.scheduled_at);
    if (body.mode != null) {
      const modeRaw = String(body.mode).trim();
      patch.mode = MEETING_MODES.has(modeRaw) ? modeRaw : null;
    }
    const { error } = await service
      .from("disability_meetings")
      .update(patch)
      .eq("id", meetingId)
      .eq("case_id", caseId)
      .eq("status", "open");
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await touchCase(service, caseId);
  } else if (action === "delete_meeting") {
    const meetingId = String(body.meeting_id ?? "").trim();
    if (!meetingId) return NextResponse.json({ error: "meeting_id requis" }, { status: 400 });
    const { data: meeting } = await service
      .from("disability_meetings")
      .select("id, notes_enc")
      .eq("id", meetingId)
      .eq("case_id", caseId)
      .maybeSingle();
    if (!meeting) return NextResponse.json({ error: "RDV introuvable" }, { status: 404 });
    if (meeting.notes_enc) {
      return NextResponse.json(
        { error: "Impossible de supprimer un rendez-vous qui contient des notes." },
        { status: 400 },
      );
    }
    const { error } = await service
      .from("disability_meetings")
      .delete()
      .eq("id", meetingId)
      .eq("case_id", caseId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await touchCase(service, caseId);
  } else if (action === "save_meeting_notes") {
    const meetingId = String(body.meeting_id ?? "").trim();
    if (!meetingId) return NextResponse.json({ error: "meeting_id requis" }, { status: 400 });
    const { data: meeting } = await service
      .from("disability_meetings")
      .select("id, status")
      .eq("id", meetingId)
      .eq("case_id", caseId)
      .maybeSingle();
    if (!meeting) return NextResponse.json({ error: "RDV introuvable" }, { status: 404 });
    if (meeting.status === "closed") {
      return NextResponse.json({ error: "Rendez-vous clôturé" }, { status: 400 });
    }
    const notes = encryptDisabilityNotes(String(body.notes ?? ""));
    const { error } = await service
      .from("disability_meetings")
      .update({ notes_enc: notes || null, updated_at: new Date().toISOString() })
      .eq("id", meetingId)
      .eq("case_id", caseId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  } else if (action === "reschedule_meeting") {
    const meetingId = String(body.meeting_id ?? "").trim();
    if (!meetingId) return NextResponse.json({ error: "meeting_id requis" }, { status: 400 });
    const scheduledAt = body.scheduled_at ? String(body.scheduled_at) : null;
    if (!scheduledAt) {
      return NextResponse.json({ error: "scheduled_at requis" }, { status: 400 });
    }
    const { error } = await service
      .from("disability_meetings")
      .update({ scheduled_at: scheduledAt, updated_at: new Date().toISOString() })
      .eq("id", meetingId)
      .eq("case_id", caseId)
      .eq("status", "open");
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await touchCase(service, caseId);
  } else if (action === "close_meeting") {
    const meetingId = String(body.meeting_id ?? "").trim();
    if (!meetingId) return NextResponse.json({ error: "meeting_id requis" }, { status: 400 });
    const { error } = await service
      .from("disability_meetings")
      .update({
        status: "closed",
        closed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", meetingId)
      .eq("case_id", caseId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await touchCase(service, caseId);
  } else if (action === "add_partner") {
    const partner = String(body.partner ?? "").trim();
    const statusRaw = body.status != null ? String(body.status).trim() : "a_contacter";
    const status = PARTNER_STATUSES.has(statusRaw) ? statusRaw : "a_contacter";
    const note = body.note != null ? String(body.note).trim() || null : null;
    if (!PARTNERS.has(partner)) {
      return NextResponse.json({ error: "Partenaire invalide" }, { status: 400 });
    }
    const { data: existing } = await service
      .from("disability_partners")
      .select("id")
      .eq("case_id", caseId)
      .eq("partner", partner)
      .limit(1)
      .maybeSingle();
    if (existing?.id) {
      return NextResponse.json({ error: "Partenaire déjà ajouté" }, { status: 400 });
    }
    const { error } = await service.from("disability_partners").insert({
      case_id: caseId,
      partner,
      status,
      note,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await touchCase(service, caseId);
  } else if (action === "set_partner_status") {
    const partnerId = String(body.partner_id ?? "").trim();
    const status = String(body.status ?? "").trim();
    if (!partnerId || !PARTNER_STATUSES.has(status)) {
      return NextResponse.json({ error: "Partenaire ou statut invalide" }, { status: 400 });
    }
    const { error } = await service
      .from("disability_partners")
      .update({ status })
      .eq("id", partnerId)
      .eq("case_id", caseId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await touchCase(service, caseId);
  } else if (action === "export_log") {
    await writeDisabilityAccessLog(service, {
      caseId,
      actorId: gate.userId,
      action: "export",
    });
  } else {
    return NextResponse.json({ error: "Action inconnue" }, { status: 400 });
  }

  const detail = await loadDisabilityCaseDetail(service, caseId);
  return NextResponse.json({
    case: detail,
    isSuperAdmin: await isSuperAdmin(),
  });
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
