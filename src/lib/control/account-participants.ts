import { fetchAuthAccessStatusForUserIds } from "@/lib/queries/learner-tracking";
import { listUserRoles, hasTutorRole } from "@/lib/auth/user-roles";
import {
  getDossierStage,
  type DossierStage,
} from "@/lib/formation-dossier/stages";
import { isUuid, onlyUuids } from "@/lib/ids/uuid";
import { getServiceRoleClient } from "@/lib/supabase/server";
import {
  formatPersonName,
  normalizeEmail,
  splitPersonName,
  type AccountMemberFormation,
  type AccountMemberPerson,
  type AccountParticipantsPayload,
  type UnlinkedParticipant,
} from "@/lib/control/account-participants-format";

export type {
  AccountMemberFormation,
  AccountMemberPerson,
  AccountParticipantsPayload,
  UnlinkedParticipant,
} from "@/lib/control/account-participants-format";
export { formatPersonName, normalizeEmail, splitPersonName } from "@/lib/control/account-participants-format";

function shortDateLabel(iso: string | null, stage: DossierStage | null) {
  if (!iso) return null;
  const date = new Date(iso.length <= 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(date.getTime())) return null;
  const label = date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  if (stage === "session") return `Session ${label}`;
  return label;
}

function contactPhone(
  profile?: { phone?: string | null } | null,
  emp?: { phone?: string | null } | null,
) {
  return String(profile?.phone ?? emp?.phone ?? "").trim() || null;
}

function displayNameFromProfile(profile: {
  full_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  reference_email?: string | null;
}) {
  const composed = [profile.first_name, profile.last_name].filter(Boolean).join(" ").trim();
  const raw = String(profile.full_name ?? "").trim() || composed;
  return formatPersonName(raw) || String(profile.email || profile.reference_email || "Sans nom");
}

/**
 * Membres du compte + formations Qualiopi (formation_participants),
 * et participants de dossiers non rattachés à un siège membre.
 */
async function settled<T>(label: string, run: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await run();
  } catch (error) {
    console.error("[account-participants]", label, error instanceof Error ? error.message : error);
    return fallback;
  }
}

type QueryResult<T> = { data?: T | null; error?: { message?: string } | null };

async function settledQuery<T>(label: string, run: () => PromiseLike<QueryResult<T>>): Promise<T | null> {
  try {
    const res = await run();
    if (res.error) {
      console.error("[account-participants]", label, res.error.message);
      return null;
    }
    return res.data ?? null;
  } catch (error) {
    console.error("[account-participants]", label, error instanceof Error ? error.message : error);
    return null;
  }
}

async function resolveOrganization(db: NonNullable<ReturnType<typeof getServiceRoleClient>>, accountId: string) {
  const direct = await settledQuery("org", () =>
    db.from("organizations").select("id, name").eq("id", accountId).maybeSingle(),
  );
  if (direct?.id) return { id: String(direct.id), name: String(direct.name ?? "ce compte") };

  const company = await settledQuery("company", () =>
    db.from("companies").select("id, name, organization_id").eq("id", accountId).maybeSingle(),
  );
  const viaCompany = company && typeof (company as { organization_id?: string }).organization_id === "string"
    ? String((company as { organization_id?: string }).organization_id)
    : "";
  if (viaCompany) {
    const org = await settledQuery("org-from-company", () =>
      db.from("organizations").select("id, name").eq("id", viaCompany).maybeSingle(),
    );
    if (org?.id) return { id: String(org.id), name: String(org.name ?? "ce compte") };
  }
  return null;
}

export async function getAccountParticipants(
  accountId: string,
): Promise<AccountParticipantsPayload | null> {
  const db = getServiceRoleClient();
  if (!db) return null;

  const org = await resolveOrganization(db, accountId);
  if (!org) return null;
  const orgId = org.id;

  const [membershipsRes, employeesRes, dossiersRes] = await Promise.all([
    settledQuery("memberships", () =>
      db.from("org_memberships").select("user_id, role, created_at").eq("org_id", orgId),
    ),
    settledQuery("employees", () =>
      db
        .from("employees")
        .select("id, first_name, last_name, email, phone, job_title, status, created_at, profile_id")
        .eq("company_id", orgId),
    ),
    settledQuery("dossiers", () =>
      db
        .from("formation_dossiers")
        .select("id, status, session_id, course_title, training_course_id")
        .eq("organization_id", orgId)
        .limit(300),
    ),
  ]);

  const memberships = (membershipsRes ?? []) as Array<{
    user_id: string;
    role: string;
    created_at: string;
  }>;
  const employees = (employeesRes ?? []) as Array<{
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    phone: string | null;
    job_title: string | null;
    status: string | null;
    created_at: string | null;
    profile_id?: string | null;
  }>;
  const dossiers = (dossiersRes ?? []) as Array<{
    id: string;
    status: string | null;
    session_id: string | null;
    course_title: string | null;
    training_course_id: string | null;
  }>;

  const memberUserIds = onlyUuids(memberships.map((m) => m.user_id));
  const dossierIds = onlyUuids(dossiers.map((d) => d.id));

  const [profilesRes, rolesByUser, participantsRes, assertionsRes] = await Promise.all([
    memberUserIds.length
      ? settledQuery("profiles", () =>
          db
            .from("profiles")
            .select("id, full_name, first_name, last_name, email, reference_email, phone, role, role_type")
            .in("id", memberUserIds),
        )
      : Promise.resolve([] as Array<Record<string, unknown>>),
    settled("roles", () => listUserRoles(db, memberUserIds), new Map<string, Set<string>>()),
    dossierIds.length
      ? settledQuery("participants", () =>
          db
            .from("formation_participants")
            .select("id, dossier_id, profile_id, job_title, created_at")
            .in("dossier_id", dossierIds),
        )
      : Promise.resolve([] as Array<Record<string, unknown>>),
    memberUserIds.length
      ? settledQuery("badges", () =>
          db.from("badge_assertions").select("id, recipient_profile_id, revoked_at").in("recipient_profile_id", memberUserIds),
        )
      : Promise.resolve([] as Array<Record<string, unknown>>),
  ]);

  const authAccessByUser = await settled(
    "auth",
    () => fetchAuthAccessStatusForUserIds(db as never, memberUserIds),
    new Map(),
  );

  const profileMap = new Map(
    ((profilesRes ?? []) as Array<{
      id: string;
      full_name?: string | null;
      first_name?: string | null;
      last_name?: string | null;
      email?: string | null;
      reference_email?: string | null;
      phone?: string | null;
      role?: string | null;
      role_type?: string | null;
    }>).map((p) => [p.id, p]),
  );

  const participantRows = (participantsRes ?? []) as Array<{
    id: string;
    dossier_id: string;
    profile_id: string;
    job_title: string | null;
    created_at: string | null;
  }>;

  const participantProfileIds = onlyUuids(participantRows.map((p) => p.profile_id));
  const missingProfileIds = participantProfileIds.filter((id) => !profileMap.has(id));
  if (missingProfileIds.length) {
    const extra = await settledQuery("extra-profiles", () =>
      db
        .from("profiles")
        .select("id, full_name, first_name, last_name, email, reference_email, phone, role, role_type")
        .in("id", missingProfileIds),
    );
    for (const p of (extra ?? []) as Array<{
      id: string;
      full_name?: string | null;
      first_name?: string | null;
      last_name?: string | null;
      email?: string | null;
      reference_email?: string | null;
      phone?: string | null;
      role?: string | null;
      role_type?: string | null;
    }>) {
      profileMap.set(p.id, p);
    }
  }

  const sessionIds = onlyUuids(dossiers.map((d) => d.session_id));
  const nextSlotBySession = new Map<string, string>();
  if (sessionIds.length) {
    const today = new Date().toISOString().slice(0, 10);
    const slots = await settledQuery("slots", () =>
      db
        .from("formation_slots")
        .select("session_id, slot_date")
        .in("session_id", sessionIds)
        .gte("slot_date", today)
        .order("slot_date", { ascending: true })
        .limit(500),
    );
    for (const slot of (slots ?? []) as Array<{
      session_id: string;
      slot_date: string;
    }>) {
      if (!nextSlotBySession.has(slot.session_id)) {
        nextSlotBySession.set(slot.session_id, slot.slot_date);
      }
    }
  }

  const dossierById = new Map(
    dossiers.map((d) => {
      const stage = getDossierStage(d.status);
      const nextDate = d.session_id ? nextSlotBySession.get(d.session_id) ?? null : null;
      return [
        d.id,
        {
          ...d,
          stage,
          nextDate,
          title: (d.course_title || "Formation").trim() || "Formation",
          dateLabel: shortDateLabel(nextDate, stage),
        },
      ] as const;
    }),
  );

  const memberIds = new Set(memberUserIds);
  const emailToMemberId = new Map<string, string>();
  for (const m of memberships) {
    const profile = profileMap.get(m.user_id);
    const email = normalizeEmail(profile?.email || profile?.reference_email);
    if (email) emailToMemberId.set(email, m.user_id);
  }

  const employeeByEmail = new Map<string, (typeof employees)[number]>();
  for (const emp of employees) {
    const email = normalizeEmail(emp.email);
    if (email) employeeByEmail.set(email, emp);
  }

  const formationsByMember = new Map<string, AccountMemberFormation[]>();
  const linkedParticipantIds = new Set<string>();

  for (const row of participantRows) {
    const dossier = dossierById.get(row.dossier_id);
    if (!dossier) continue;
    const profile = profileMap.get(row.profile_id);
    const email = normalizeEmail(profile?.email || profile?.reference_email);
    let linkedUserId: string | null = null;
    if (memberIds.has(row.profile_id)) {
      linkedUserId = row.profile_id;
    } else if (email && emailToMemberId.has(email)) {
      linkedUserId = emailToMemberId.get(email)!;
    }

    const formation: AccountMemberFormation = {
      dossierId: row.dossier_id,
      participantId: row.id,
      title: dossier.title,
      stage: dossier.stage,
      status: String(dossier.status ?? ""),
      nextDate: dossier.nextDate,
      dateLabel: dossier.dateLabel,
    };

    if (linkedUserId) {
      linkedParticipantIds.add(row.id);
      const list = formationsByMember.get(linkedUserId) ?? [];
      if (!list.some((f) => f.dossierId === formation.dossierId)) list.push(formation);
      formationsByMember.set(linkedUserId, list);
    }
  }

  const assertionRows = (assertionsRes ?? []) as Array<{
    recipient_profile_id: string;
    revoked_at: string | null;
  }>;
  const badgesByUser = new Map<string, number>();
  for (const row of assertionRows) {
    if (row.revoked_at) continue;
    badgesByUser.set(
      row.recipient_profile_id,
      (badgesByUser.get(row.recipient_profile_id) ?? 0) + 1,
    );
  }

  // Profils pour compter les 3 tests (membres + employés liés)
  const testProfileIds = onlyUuids([
    ...memberUserIds,
    ...employees.map((e) => e.profile_id),
  ]);
  const testsDoneByProfile = new Map<string, number>();
  if (testProfileIds.length) {
    const [disc, idmc, softLearner, softEmployee] = await Promise.all([
      settledQuery("disc", () => db.from("disc_resultats").select("profile_id").in("profile_id", testProfileIds)),
      settledQuery("idmc", () => db.from("idmc_resultats").select("profile_id").in("profile_id", testProfileIds)),
      settledQuery("soft-apprenant", () =>
        db.from("soft_skills_resultats").select("learner_id").in("learner_id", testProfileIds),
      ),
      settledQuery("soft-salarie", () =>
        db.from("soft_skills_resultats_salarie").select("learner_id").in("learner_id", testProfileIds),
      ),
    ]);
    const discIds = new Set((disc ?? []).map((row) => String((row as { profile_id?: string }).profile_id ?? "")));
    const idmcIds = new Set((idmc ?? []).map((row) => String((row as { profile_id?: string }).profile_id ?? "")));
    const softIds = new Set([
      ...(softLearner ?? []).map((row) => String((row as { learner_id?: string }).learner_id ?? "")),
      ...(softEmployee ?? []).map((row) => String((row as { learner_id?: string }).learner_id ?? "")),
    ]);
    for (const id of testProfileIds) {
      let n = 0;
      if (discIds.has(id)) n += 1;
      if (idmcIds.has(id)) n += 1;
      if (softIds.has(id)) n += 1;
      testsDoneByProfile.set(id, n);
    }
  }

  const TESTS_TOTAL = 3;

  const members: AccountMemberPerson[] = memberships.map((member) => {
    const profile = profileMap.get(member.user_id);
    const email = String(profile?.email || profile?.reference_email || "");
    const emp = employeeByEmail.get(normalizeEmail(email));
    const isTutor = hasTutorRole(
      rolesByUser.get(member.user_id),
      member.role,
      profile?.role || profile?.role_type,
    );
    const displayRole = member.role === "tutor" ? "learner" : member.role;
    const name = profile
      ? displayNameFromProfile(profile)
      : formatPersonName([emp?.first_name, emp?.last_name].filter(Boolean).join(" ")) || "Sans nom";
    const firstName =
      formatPersonName(profile?.first_name) ||
      formatPersonName(emp?.first_name) ||
      splitPersonName(name).firstName ||
      null;
    const lastName =
      formatPersonName(profile?.last_name) ||
      formatPersonName(emp?.last_name) ||
      splitPersonName(name).lastName ||
      null;
    const formations = (formationsByMember.get(member.user_id) ?? []).sort((a, b) =>
      (a.nextDate || "9999").localeCompare(b.nextDate || "9999"),
    );
    const testProfileId =
      String(emp?.profile_id ?? "").trim() || member.user_id;
    const auth = authAccessByUser.get(member.user_id);
    const lastSignInAt = auth?.lastSignInAt ?? null;
    return {
      userId: member.user_id,
      employeeId: emp?.id ? String(emp.id) : null,
      name,
      firstName,
      lastName,
      email,
      phone: contactPhone(profile, emp),
      role: displayRole,
      jobTitle: emp?.job_title || null,
      isTutor,
      invited: false,
      invitedAt: null,
      formations,
      badges: badgesByUser.get(member.user_id) ?? 0,
      testsDone: testsDoneByProfile.get(testProfileId) ?? 0,
      testsTotal: TESTS_TOTAL,
      passwordSet: auth?.authFound ? Boolean(auth.passwordSet) : null,
      lastSignInAt,
      lastSeenAt: lastSignInAt,
    };
  });

  const knownEmails = new Set(members.map((m) => normalizeEmail(m.email)).filter(Boolean));
  const knownUserIds = new Set(members.map((m) => m.userId));

  // Employés avec profil Auth mais sans org_membership → auto-rattacher + ne plus afficher « invitation ».
  const orphanEmployees = employees.filter((emp) => {
    if (emp.status === "inactive") return false;
    const email = normalizeEmail(emp.email);
    if (email && knownEmails.has(email)) return false;
    const profileId = String(emp.profile_id ?? "").trim();
    return Boolean(profileId) && !knownUserIds.has(profileId);
  });
  const orphanProfileIds = onlyUuids(orphanEmployees.map((emp) => emp.profile_id));
  const orphanAuth =
    orphanProfileIds.length > 0
      ? await settled(
          "orphan-auth",
          () => fetchAuthAccessStatusForUserIds(db as never, orphanProfileIds),
          new Map(),
        )
      : new Map();

  for (const emp of orphanEmployees) {
    const profileId = String(emp.profile_id ?? "").trim();
    if (!profileId) continue;
    const auth = orphanAuth.get(profileId);
    const testsDone = testsDoneByProfile.get(profileId) ?? 0;
    const activated =
      Boolean(auth?.lastSignInAt) || auth?.passwordSet === true || testsDone > 0 || auth?.authFound === true;

    if (activated && isUuid(profileId)) {
      await settledQuery("backfill-membership", () =>
        db.from("org_memberships").upsert(
          { org_id: orgId, user_id: profileId, role: "learner" },
          { onConflict: "org_id,user_id" },
        ),
      );
    }

    let profile = profileMap.get(profileId);
    if (!profile) {
      const extra = isUuid(profileId)
        ? await settledQuery("orphan-profile", () =>
            db
              .from("profiles")
              .select("id, full_name, first_name, last_name, email, reference_email, phone, role, role_type")
              .eq("id", profileId)
              .maybeSingle(),
          )
        : null;
      if (extra) {
        const row = extra as {
          id: string;
          full_name?: string | null;
          first_name?: string | null;
          last_name?: string | null;
          email?: string | null;
          reference_email?: string | null;
          phone?: string | null;
          role?: string | null;
          role_type?: string | null;
        };
        profile = row;
        profileMap.set(profileId, row);
      }
    }

    const email =
      String(profile?.email || profile?.reference_email || emp.email || "").trim() ||
      String(emp.email ?? "");
    const name = profile
      ? displayNameFromProfile(profile)
      : formatPersonName([emp.first_name, emp.last_name].filter(Boolean).join(" ")) ||
        "Collaborateur";
    const lastSignInAt = auth?.lastSignInAt ?? null;

    members.push({
      userId: profileId,
      employeeId: String(emp.id),
      name,
      firstName:
        formatPersonName(profile?.first_name) ||
        formatPersonName(emp.first_name) ||
        splitPersonName(name).firstName ||
        null,
      lastName:
        formatPersonName(profile?.last_name) ||
        formatPersonName(emp.last_name) ||
        splitPersonName(name).lastName ||
        null,
      email,
      phone: contactPhone(profile, emp),
      role: "learner",
      jobTitle: emp.job_title,
      isTutor: false,
      invited: !activated,
      invitedAt: activated ? null : emp.created_at ? String(emp.created_at) : null,
      formations: [],
      badges: badgesByUser.get(profileId) ?? 0,
      testsDone,
      testsTotal: TESTS_TOTAL,
      passwordSet: auth?.authFound ? Boolean(auth.passwordSet) : null,
      lastSignInAt,
      lastSeenAt: lastSignInAt,
    });
    knownEmails.add(normalizeEmail(email));
    knownUserIds.add(profileId);
  }

  for (const emp of employees) {
    const email = normalizeEmail(emp.email);
    if (!email || knownEmails.has(email)) continue;
    if (emp.status === "inactive") continue;
    const testProfileId = String(emp.profile_id ?? "").trim();
    if (testProfileId && knownUserIds.has(testProfileId)) continue;
    const name =
      formatPersonName([emp.first_name, emp.last_name].filter(Boolean).join(" ")) || "Invitation";
    members.push({
      userId: `employee:${emp.id}`,
      employeeId: String(emp.id),
      name,
      firstName: formatPersonName(emp.first_name) || null,
      lastName: formatPersonName(emp.last_name) || null,
      email: String(emp.email ?? ""),
      phone: contactPhone(null, emp),
      role: "invited",
      jobTitle: emp.job_title,
      isTutor: false,
      invited: true,
      invitedAt: emp.created_at ? String(emp.created_at) : null,
      formations: [],
      badges: 0,
      testsDone: testProfileId ? (testsDoneByProfile.get(testProfileId) ?? 0) : 0,
      testsTotal: TESTS_TOTAL,
      passwordSet: null,
      lastSignInAt: null,
      lastSeenAt: null,
    });
  }

  const unlinkedMap = new Map<string, UnlinkedParticipant>();
  for (const row of participantRows) {
    if (linkedParticipantIds.has(row.id)) continue;
    const dossier = dossierById.get(row.dossier_id);
    if (!dossier) continue;
    const profile = profileMap.get(row.profile_id);
    const emailRaw = profile?.email || profile?.reference_email || null;
    const email = emailRaw ? normalizeEmail(emailRaw) : null;
    const name = profile
      ? displayNameFromProfile(profile)
      : "Participant";
    const key = email || `name:${name.toLowerCase()}:${row.profile_id}`;
    const formation: AccountMemberFormation = {
      dossierId: row.dossier_id,
      participantId: row.id,
      title: dossier.title,
      stage: dossier.stage,
      status: String(dossier.status ?? ""),
      nextDate: dossier.nextDate,
      dateLabel: dossier.dateLabel,
    };
    const existing = unlinkedMap.get(key);
    if (existing) {
      if (!existing.profileIds.includes(row.profile_id)) existing.profileIds.push(row.profile_id);
      existing.participantIds.push(row.id);
      if (!existing.dossierIds.includes(row.dossier_id)) existing.dossierIds.push(row.dossier_id);
      if (!existing.formations.some((f) => f.dossierId === formation.dossierId)) {
        existing.formations.push(formation);
      }
    } else {
      unlinkedMap.set(key, {
        key,
        email: emailRaw ? String(emailRaw).trim() : null,
        name,
        firstName: formatPersonName(profile?.first_name) || splitPersonName(name).firstName || null,
        lastName: formatPersonName(profile?.last_name) || splitPersonName(name).lastName || null,
        profileIds: [row.profile_id],
        participantIds: [row.id],
        dossierIds: [row.dossier_id],
        formations: [formation],
      });
    }
  }

  members.sort((a, b) => (a.name || "").localeCompare(b.name || "", "fr"));
  const unlinked = [...unlinkedMap.values()].sort((a, b) => (a.name || "").localeCompare(b.name || "", "fr"));

  return {
    organizationId: String(org.id),
    organizationName: String(org.name ?? "ce compte"),
    members,
    unlinked,
  };
}
