import type { SupabaseClient } from "@supabase/supabase-js";

import { formatCompanyName, formatPersonName } from "@/lib/cfa/format-org-name";
import { looksLikeTestAccount } from "@/lib/control/test-account";
import { workplaceAccommodationsForTutor } from "@/lib/handicap/workplace-for-tutor";
import { loadTutorCalendar } from "@/lib/tuteur/calendar-server";
import { listEvaluations, listTutorMissions, loadBookletBoard, missionBucket, relationMissing } from "@/lib/tuteur/followup-server";
import { buildTutorHome } from "@/lib/tuteur/tutor-home-server";

export const TUTOR_SOFT_CAP = 2;
export const TUTOR_HARD_CAP = 3;
const REMINDER_GAP_MS = 3 * 24 * 60 * 60 * 1000;

export type TutorFileTask = {
  id: string;
  kind: "mission" | "livret" | "evaluation" | "absence";
  taskId: string;
  title: string;
  context: string;
  status: "a_valider" | "a_signer" | "a_venir" | "fait";
  waitingSince: string | null;
  learnerId: string | null;
  learnerName: string | null;
  canRemind: boolean;
};

export type TutorFilePayload = {
  tutor: {
    id: string;
    userId: string | null;
    firstName: string;
    lastName: string;
    displayName: string;
    missingName: boolean;
    roleLabel: string;
    email: string;
    phone: string | null;
    jobTitle: string | null;
    companyId: string | null;
    companyName: string | null;
    availability: string | null;
    preferredChannel: string | null;
    qualificationLevel: string | null;
    experienceYears: number | null;
    conditionsVerifiedAt: string | null;
    tutorTrainingCompletedAt: string | null;
    isTest: boolean;
    lastSignInAt: string | null;
    activity: { tone: "green" | "amber" | "red" | "gray"; label: string };
    apprenticeCount: number;
  };
  apprentices: Array<{
    applicationId: string | null;
    learnerId: string | null;
    name: string;
    formation: string | null;
    contractStart: string | null;
    contractEnd: string | null;
    place: "entreprise" | "ecole" | null;
    placeUntil: string | null;
    schoolProgress: number | null;
    missionsValidated: number;
    missionsTotal: number;
    unjustifiedAbsences: number;
    nextSchoolPeriod: string | null;
    schoolReferent: string | null;
    workplaceAccommodations: Array<{ id: string; label: string }>;
  }>;
  tasks: TutorFileTask[];
  lateTaskCount: number;
  nextAppointment: {
    title: string;
    startsAt: string;
    location: string | null;
    participants: string;
    status: string;
  } | null;
  messages: Array<{
    id: string;
    at: string;
    body: string;
    fromTutor: boolean;
    authorName: string;
    learnerHint: string | null;
  }>;
  notes: Array<{
    id: string;
    kind: "internal" | "call";
    body: string;
    at: string;
    authorName: string;
  }>;
  reminders: Array<{ taskId: string; sentAt: string }>;
  documents: Array<{
    id: string;
    kind: string;
    title: string;
    statusLabel: string | null;
    openedAt: string | null;
    url: string | null;
  }>;
  attachable: Array<{ applicationId: string; name: string; email: string }>;
};

function daysAgo(iso: string | null) {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((Date.now() - t) / 86400000));
}

function activityFrom(lastSignInAt: string | null) {
  if (!lastSignInAt) return { tone: "gray" as const, label: "Jamais connecté" };
  const days = daysAgo(lastSignInAt) ?? 999;
  if (days < 7) return { tone: "green" as const, label: days <= 1 ? "Active sur son espace · récemment" : `Active sur son espace · il y a ${days} j` };
  if (days <= 30) return { tone: "amber" as const, label: `Dernière connexion il y a ${days} j` };
  return { tone: "red" as const, label: `Inactive · ${days} j` };
}

function relativeDays(iso: string | null) {
  const n = daysAgo(iso);
  if (n == null) return "";
  if (n === 0) return "aujourd’hui";
  if (n === 1) return "il y a 1 jour";
  return `il y a ${n} jours`;
}

export function isTestTutor(row: { is_test?: boolean | null; email?: string | null; first_name?: string | null; last_name?: string | null }) {
  return (
    row.is_test === true ||
    looksLikeTestAccount({
      email: row.email,
      name: `${row.first_name ?? ""} ${row.last_name ?? ""}`,
    })
  );
}

export async function listCompanyTutors(db: SupabaseClient) {
  let rows = await db
    .from("company_tutors")
    .select("id, user_id, first_name, last_name, email, job_title, company_id, is_test, activated_at")
    .order("last_name");
  if (rows.error && /is_test|schema cache|column/i.test(rows.error.message)) {
    rows = await db
      .from("company_tutors")
      .select("id, user_id, first_name, last_name, email, job_title, company_id, activated_at")
      .order("last_name");
  }
  const list = (rows.error ? [] : rows.data ?? []) as Array<Record<string, unknown>>;
  const companyIds = [...new Set(list.map((row) => String(row.company_id ?? "")).filter(Boolean))];
  const companies = companyIds.length
    ? await db.from("cfa_companies").select("id, company_name").in("id", companyIds)
    : { data: [] as Array<{ id: string; company_name: string }> };
  const companyName = new Map((companies.data ?? []).map((row) => [String(row.id), formatCompanyName(row.company_name)]));
  const tutorIds = list.map((row) => String(row.id));
  const placements = tutorIds.length
    ? await db.from("apprentice_placements").select("tutor_id").in("tutor_id", tutorIds).eq("status", "active")
    : { data: [] as Array<{ tutor_id: string }> };
  const counts = new Map<string, number>();
  for (const row of placements.data ?? []) {
    const id = String(row.tutor_id);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return list.map((row) => {
    const first = String(row.first_name ?? "").trim();
    const last = String(row.last_name ?? "").trim();
    const email = String(row.email ?? "");
    const name = formatPersonName(`${first} ${last}`.trim()) || email;
    return {
      id: String(row.id),
      userId: row.user_id ? String(row.user_id) : null,
      name,
      missingName: !first && !last,
      email,
      jobTitle: row.job_title ? String(row.job_title) : null,
      companyName: companyName.get(String(row.company_id ?? "")) ?? "",
      apprenticeCount: counts.get(String(row.id)) ?? 0,
      isTest: isTestTutor({
        is_test: row.is_test === true,
        email,
        first_name: first,
        last_name: last,
      }),
    };
  });
}

export async function loadTutorFile(db: SupabaseClient, companyTutorId: string): Promise<TutorFilePayload | null> {
  const tutorRes = await db.from("company_tutors").select("*").eq("id", companyTutorId).maybeSingle();
  if (tutorRes.error || !tutorRes.data) return null;
  const row = tutorRes.data as Record<string, unknown>;
  const userId = row.user_id ? String(row.user_id) : null;
  const first = String(row.first_name ?? "").trim();
  const last = String(row.last_name ?? "").trim();
  const email = String(row.email ?? "");
  const missingName = !first && !last;
  const displayName = missingName ? email : formatPersonName(`${first} ${last}`);
  const companyId = row.company_id ? String(row.company_id) : null;
  const company = companyId
    ? await db.from("cfa_companies").select("id, company_name").eq("id", companyId).maybeSingle()
    : { data: null };

  let lastSignInAt: string | null = null;
  if (userId) {
    try {
      const authUser = await db.auth.admin.getUserById(userId);
      lastSignInAt = authUser.data.user?.last_sign_in_at ?? null;
    } catch {
      lastSignInAt = null;
    }
  }

  const placements = await db
    .from("apprentice_placements")
    .select("id, apprentice_id, status, started_at")
    .eq("tutor_id", companyTutorId)
    .eq("status", "active");
  const applicationIds = (placements.data ?? []).map((item) => String(item.apprentice_id));
  const apps = applicationIds.length
    ? await db
        .from("cfa_applications")
        .select("id, profile_id, first_name, last_name, email, specialization")
        .in("id", applicationIds)
    : { data: [] as Array<Record<string, unknown>> };
  const appById = new Map((apps.data ?? []).map((item) => [String(item.id), item]));

  const contracts = userId
    ? await db
        .from("alternance_contracts")
        .select("application_id, apprentice_id, title, start_date, end_date, status")
        .eq("company_tutor_id", companyTutorId)
        .in("status", ["active", "signed"])
    : { data: [] as Array<Record<string, unknown>> };

  const home = userId ? await buildTutorHome(db, userId, displayName || email) : null;
  const missions = userId ? await listTutorMissions(db, userId) : [];
  const evaluations = userId ? await listEvaluations(db, userId) : [];
  const calendar = userId ? await loadTutorCalendar(db, userId, null) : null;
  const homeByLearner = new Map((home?.students ?? []).map((item) => [item.learnerId, item]));

  const apprentices = await Promise.all(
    (placements.data ?? []).map(async (placement) => {
      const app = appById.get(String(placement.apprentice_id));
      const learnerId = app?.profile_id ? String(app.profile_id) : null;
      const homeStudent = learnerId ? homeByLearner.get(learnerId) : undefined;
      const contract = (contracts.data ?? []).find(
        (item) => String(item.application_id ?? "") === String(placement.apprentice_id) || String(item.apprentice_id ?? "") === learnerId,
      );
      const booklet = userId && learnerId ? await loadBookletBoard(db, userId, learnerId) : null;
      const workplace = learnerId ? await workplaceAccommodationsForTutor(db, learnerId) : { items: [] };
      return {
        applicationId: String(placement.apprentice_id),
        learnerId,
        name: formatPersonName(`${app?.first_name ?? ""} ${app?.last_name ?? ""}`.trim()) || homeStudent?.displayName || "Alternant",
        formation: homeStudent?.formation || (app?.specialization ? String(app.specialization) : contract?.title ? String(contract.title) : null),
        contractStart: contract?.start_date ? String(contract.start_date) : placement.started_at ? String(placement.started_at).slice(0, 10) : null,
        contractEnd: contract?.end_date ? String(contract.end_date) : null,
        place: homeStudent?.todayPlace === "ecole" || homeStudent?.todayPlace === "entreprise" ? homeStudent.todayPlace : null,
        placeUntil: null,
        schoolProgress: null,
        missionsValidated: homeStudent?.missionsValidees ?? 0,
        missionsTotal: homeStudent?.missionsTotal ?? 0,
        unjustifiedAbsences: (homeStudent?.signals ?? []).filter((s) => /absence/i.test(s)).length,
        nextSchoolPeriod: homeStudent?.nextDeadline,
        schoolReferent: booklet?.identity?.referent ?? null,
        workplaceAccommodations: workplace.items.map((item) => ({ id: item.id, label: item.label })),
      };
    }),
  );

  const reminders = userId
    ? await db
        .from("tutor_task_reminders")
        .select("task_kind, task_id, sent_at")
        .eq("tutor_user_id", userId)
        .order("sent_at", { ascending: false })
        .limit(200)
    : { data: [] as Array<{ task_kind: string; task_id: string; sent_at: string }>, error: null };
  const lastReminder = new Map<string, number>();
  for (const item of reminders.data ?? []) {
    const key = `${item.task_kind}:${item.task_id}`;
    if (!lastReminder.has(key)) lastReminder.set(key, new Date(String(item.sent_at)).getTime());
  }
  const canRemind = (kind: string, id: string) => {
    const at = lastReminder.get(`${kind}:${id}`);
    return !at || Date.now() - at >= REMINDER_GAP_MS;
  };

  const tasks: TutorFileTask[] = [];
  for (const mission of missions) {
    const bucket = missionBucket(mission);
    const waiting = mission.submittedAt;
    const status =
      bucket === "validees" ? "fait" : bucket === "a_valider" ? "a_valider" : mission.late ? "a_valider" : "a_venir";
    tasks.push({
      id: `mission-${mission.id}`,
      kind: "mission",
      taskId: mission.id,
      title: status === "a_valider" ? `Valider la mission « ${mission.title} »` : mission.title,
      context: `${mission.learnerName}${waiting ? ` a envoyé sa preuve le ${new Date(waiting).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} · ${relativeDays(waiting)}` : ""}`,
      status,
      waitingSince: waiting,
      learnerId: mission.learnerId,
      learnerName: mission.learnerName,
      canRemind: status !== "fait" && canRemind("mission", mission.id),
    });
  }
  if (userId) {
    for (const student of home?.students ?? []) {
      const board = await loadBookletBoard(db, userId, student.learnerId);
      for (const period of board.periods as Array<Record<string, unknown>>) {
        const st = String(period.status ?? "");
        if (st === "signed") {
          tasks.push({
            id: `livret-${period.id}`,
            kind: "livret",
            taskId: String(period.id),
            title: "Livret d’apprentissage signé",
            context: student.displayName,
            status: "fait",
            waitingSince: null,
            learnerId: student.learnerId,
            learnerName: student.displayName,
            canRemind: false,
          });
          continue;
        }
        if (st !== "awaiting_tutor") continue;
        tasks.push({
          id: `livret-${period.id}`,
          kind: "livret",
          taskId: String(period.id),
          title: "Signer le livret d’apprentissage",
          context: `${student.displayName} · période ${period.index ?? ""}`,
          status: "a_signer",
          waitingSince: period.end_date ? String(period.end_date) : null,
          learnerId: student.learnerId,
          learnerName: student.displayName,
          canRemind: canRemind("livret", String(period.id)),
        });
      }
    }
  }
  for (const evaluation of evaluations) {
    const status = evaluation.status === "sent" ? "fait" : evaluation.status === "to_fill" ? "a_valider" : "a_venir";
    tasks.push({
      id: `eval-${evaluation.id}`,
      kind: "evaluation",
      taskId: evaluation.id,
      title: evaluation.status === "to_fill" ? "Évaluation de mi-parcours" : `Évaluation (${evaluation.type})`,
      context: evaluation.studentName,
      status,
      waitingSince: evaluation.dueDate,
      learnerId: evaluation.studentId,
      learnerName: evaluation.studentName,
      canRemind: status !== "fait" && canRemind("evaluation", evaluation.id),
    });
  }
  const absences = userId
    ? await db.from("school_absences").select("id, learner_id, status, created_at").in(
        "learner_id",
        (home?.students ?? []).map((item) => item.learnerId),
      )
    : { data: [] as Array<Record<string, unknown>>, error: null };
  if (!relationMissing(absences.error)) {
    for (const row of absences.data ?? []) {
      if (String(row.status) !== "proof_sent") continue;
      const learner = home?.students.find((item) => item.learnerId === String(row.learner_id));
      tasks.push({
        id: `abs-${row.id}`,
        kind: "absence",
        taskId: String(row.id),
        title: "Absence à confirmer",
        context: learner?.displayName ?? "Alternant",
        status: "a_valider",
        waitingSince: row.created_at ? String(row.created_at) : null,
        learnerId: String(row.learner_id),
        learnerName: learner?.displayName ?? null,
        canRemind: canRemind("absence", String(row.id)),
      });
    }
  }

  const lateTaskCount = tasks.filter((task) => {
    if (task.status === "fait" || task.status === "a_venir") return false;
    const days = daysAgo(task.waitingSince);
    return days != null && days > 7;
  }).length;

  const upcoming = calendar?.upcoming?.[0];
  const nextApptRow = userId
    ? await db
        .from("tutor_appointments")
        .select("id, apprentice_id, type, starts_at, location, is_remote, notes")
        .eq("tutor_id", userId)
        .gte("starts_at", new Date().toISOString())
        .order("starts_at", { ascending: true })
        .limit(1)
        .maybeSingle()
    : { data: null, error: null };
  const nextAppointment = nextApptRow.data
    ? {
        title: upcoming?.title || "Prochain rendez-vous",
        startsAt: String(nextApptRow.data.starts_at),
        location: nextApptRow.data.is_remote ? "Visio" : nextApptRow.data.location ? String(nextApptRow.data.location) : null,
        participants: displayName,
        status: "Planifié",
      }
    : null;

  const messages: TutorFilePayload["messages"] = [];
  if (userId) {
    const parts = await db.from("tutor_conversation_participants").select("conversation_id").eq("user_id", userId);
    const ids = (parts.data ?? []).map((item) => String(item.conversation_id));
    if (ids.length) {
      const rows = await db
        .from("tutor_messages")
        .select("id, sender_id, body, created_at, conversation_id")
        .in("conversation_id", ids)
        .order("created_at", { ascending: false })
        .limit(40);
      const senderIds = [...new Set((rows.data ?? []).map((item) => String(item.sender_id)))];
      const people = senderIds.length
        ? await db.from("profiles").select("id, first_name, last_name, full_name").in("id", senderIds)
        : { data: [] as Array<Record<string, unknown>> };
      const names = new Map(
        (people.data ?? []).map((item) => [
          String(item.id),
          formatPersonName(`${item.first_name ?? ""} ${item.last_name ?? ""}`.trim()) || String(item.full_name ?? "Contact"),
        ]),
      );
      for (const item of rows.data ?? []) {
        messages.push({
          id: String(item.id),
          at: String(item.created_at),
          body: String(item.body ?? ""),
          fromTutor: String(item.sender_id) === userId,
          authorName: names.get(String(item.sender_id)) ?? "Contact",
          learnerHint: null,
        });
      }
    }
  }

  const notesRows = userId
    ? await db
        .from("tutor_staff_notes")
        .select("id, kind, body, occurred_at, author_id")
        .eq("tutor_user_id", userId)
        .order("occurred_at", { ascending: false })
        .limit(40)
    : { data: [] as Array<Record<string, unknown>>, error: null };
  const noteAuthors = [...new Set((notesRows.data ?? []).map((item) => String(item.author_id ?? "")).filter(Boolean))];
  const notePeople = noteAuthors.length
    ? await db.from("profiles").select("id, first_name, last_name, full_name").in("id", noteAuthors)
    : { data: [] as Array<Record<string, unknown>> };
  const noteNames = new Map(
    (notePeople.data ?? []).map((item) => [
      String(item.id),
      formatPersonName(`${item.first_name ?? ""} ${item.last_name ?? ""}`.trim()) || String(item.full_name ?? "Byound"),
    ]),
  );
  const notes = (notesRows.error ? [] : notesRows.data ?? []).map((item) => ({
    id: String(item.id),
    kind: (item.kind === "call" ? "call" : "internal") as "internal" | "call",
    body: String(item.body ?? ""),
    at: String(item.occurred_at ?? ""),
    authorName: noteNames.get(String(item.author_id ?? "")) ?? "Byound",
  }));

  const docs = userId
    ? await db.from("tutor_shared_documents").select("*").eq("tutor_user_id", userId).order("created_at", { ascending: false })
    : { data: [] as Array<Record<string, unknown>>, error: null };
  const documents = await Promise.all(
    (docs.error ? [] : docs.data ?? []).map(async (item) => {
      const path = item.storage_path ? String(item.storage_path) : "";
      const bucket = String(item.storage_bucket ?? "cfa-applications");
      let url: string | null = null;
      if (path) {
        const signed = await db.storage.from(bucket).createSignedUrl(path, 3600);
        url = signed.data?.signedUrl ?? null;
      }
      return {
        id: String(item.id),
        kind: String(item.kind ?? "other"),
        title: String(item.title ?? "Document"),
        statusLabel: item.status_label ? String(item.status_label) : null,
        openedAt: item.opened_at ? String(item.opened_at) : null,
        url,
      };
    }),
  );

  if (userId) {
    const views = await db.from("tutor_resource_views").select("resource_id, viewed_at").eq("user_id", userId);
    const featured = await db.from("tutor_resources").select("id, title").eq("is_featured", true).eq("published", true).limit(1).maybeSingle();
    if (featured.data) {
      const seen = (views.data ?? []).find((item) => String(item.resource_id) === String(featured.data.id));
      documents.push({
        id: `guide-${featured.data.id}`,
        kind: "guide",
        title: String(featured.data.title ?? "Guide du tuteur"),
        statusLabel: seen ? "Lu" : "Disponible",
        openedAt: seen?.viewed_at ? String(seen.viewed_at) : null,
        url: null,
      });
    }
  }

  const unassigned = await db
    .from("cfa_applications")
    .select("id, first_name, last_name, email")
    .in("status", ["admitted", "contract"]);
  const placedSet = new Set(applicationIds);
  const attachable = (unassigned.data ?? [])
    .filter((item) => !placedSet.has(String(item.id)))
    .slice(0, 40)
    .map((item) => ({
      applicationId: String(item.id),
      name: formatPersonName(`${item.first_name ?? ""} ${item.last_name ?? ""}`.trim()) || String(item.email ?? ""),
      email: String(item.email ?? ""),
    }));

  return {
    tutor: {
      id: companyTutorId,
      userId,
      firstName: first,
      lastName: last,
      displayName,
      missingName,
      roleLabel: "Tuteur",
      email,
      phone: row.phone ? String(row.phone) : null,
      jobTitle: row.job_title ? String(row.job_title) : null,
      companyId,
      companyName: company.data ? formatCompanyName(String(company.data.company_name ?? "")) : null,
      availability: row.availability ? String(row.availability) : null,
      preferredChannel: row.preferred_channel ? String(row.preferred_channel) : null,
      qualificationLevel: row.qualification_level ? String(row.qualification_level) : null,
      experienceYears: typeof row.experience_years === "number" ? row.experience_years : row.experience_years ? Number(row.experience_years) : null,
      conditionsVerifiedAt: row.conditions_verified_at ? String(row.conditions_verified_at) : null,
      tutorTrainingCompletedAt: row.tutor_training_completed_at ? String(row.tutor_training_completed_at) : null,
      isTest: isTestTutor({ is_test: row.is_test === true, email, first_name: first, last_name: last }),
      lastSignInAt,
      activity: activityFrom(lastSignInAt),
      apprenticeCount: apprentices.length,
    },
    apprentices,
    tasks,
    lateTaskCount,
    nextAppointment,
    messages,
    notes,
    reminders: (reminders.data ?? []).map((item) => ({ taskId: String(item.task_id), sentAt: String(item.sent_at) })),
    documents,
    attachable,
  };
}
