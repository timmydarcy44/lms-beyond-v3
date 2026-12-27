import { isByoundCarePraticienEmail } from "@/lib/care/praticien-emails";
import { isCarePatientAccount } from "@/lib/auth/post-login-redirect";
import { profileRolesIndicateSchoolDashboard } from "@/lib/auth/school-access";
import type { SupabaseClient } from "@supabase/supabase-js";

export type DashboardSpace = {
  key: string;
  title: string;
  href: string;
  description: string;
  category?: string;
};

export type ProfileRoutingInput = {
  id: string;
  email?: string | null;
  role?: string | null;
  role_type?: string | null;
  school_id?: string | null;
  company_id?: string | null;
  /** Colonne optionnelle si présente en base */
  roles?: string[] | null;
};

const ENTREPRISE_PROFILE_ROLES = new Set([
  "admin_hr",
  "rh",
  "entreprise",
  "manager",
  "client",
  "owner",
]);

/** Plusieurs lignes profil / même email : on privilégie le compte RH. */
export function pickPreferredProfileForLogin<T extends ProfileRoutingInput>(
  userId: string,
  rows: T[],
): T | null {
  if (!rows.length) return null;
  const isHr = (row: T) =>
    ENTREPRISE_PROFILE_ROLES.has(normalize(row.role)) ||
    ENTREPRISE_PROFILE_ROLES.has(normalize(row.role_type));
  return rows.find(isHr) ?? rows.find((row) => String(row.id ?? "") === userId) ?? rows[0] ?? null;
}

const normalize = (value: unknown) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");

const SPACE_BY_KEY: Record<string, DashboardSpace> = {
  super_admin: {
    key: "super_admin",
    title: "Administration Beyond",
    href: "/super",
    description: "Super-administration, CRM et paramètres plateforme.",
    category: "ADMIN",
  },
  entreprise: {
    key: "entreprise",
    title: "Espace Entreprise",
    href: "/dashboard/entreprise",
    description: "RH, collaborateurs, diagnostics et marketplace BCT.",
    category: "ENTREPRISE",
  },
  apprenant: {
    key: "apprenant",
    title: "Espace Apprenant",
    href: "/dashboard/apprenant",
    description: "Formations, tests, badges et parcours personnel.",
    category: "APPRENANT",
  },
  formateur: {
    key: "formateur",
    title: "Espace Formateur",
    href: "/dashboard/formateur",
    description: "Création de formations et suivi des apprenants.",
    category: "FORMATION",
  },
  expert: {
    key: "expert",
    title: "Espace Expert",
    href: "/dashboard/expert",
    description: "Interventions, certifications et activité expert.",
    category: "EXPERT",
  },
  praticien_bct: {
    key: "praticien_bct",
    title: "Espace praticien · Byound Care",
    href: "/dashboard/praticien",
    description: "Cabinet, rendez-vous, CRM et facturation Byound Care.",
    category: "PRATICIEN",
  },
  ecole: {
    key: "ecole",
    title: "Espace École",
    href: "/dashboard/ecole",
    description: "Alternants, classes et partenaires entreprises.",
    category: "ÉCOLE",
  },
  tuteur: {
    key: "tuteur",
    title: "Espace Tuteur",
    href: "/dashboard/tuteur",
    description: "Suivi alternance, missions et évaluations.",
    category: "TUTEUR",
  },
  club: {
    key: "club",
    title: "Beyond Network — Club",
    href: "/dashboard/club",
    description: "Partenaires, CRM et communication réseau.",
    category: "RÉSEAU",
  },
  partenaire: {
    key: "partenaire",
    title: "Espace Partenaire",
    href: "/dashboard/partenaire",
    description: "Interface partenaires du club.",
    category: "RÉSEAU",
  },
  salarie: {
    key: "salarie",
    title: "Espace Collaborateur",
    href: "/dashboard/salarie",
    description: "Diagnostics, coachings et suivi personnel.",
    category: "COLLABORATEUR",
  },
  patient: {
    key: "patient",
    title: "Espace Patient",
    href: "/dashboard/patient",
    description: "Rendez-vous Byound Care, praticien et suivi.",
    category: "CARE",
  },
  student_lms: {
    key: "student_lms",
    title: "Mes formations",
    href: "/dashboard/student/learning",
    description: "Parcours LMS et progression.",
    category: "FORMATION",
  },
};

/** Rôles normalisés → clé d'espace dashboard */
const ROLE_TO_SPACE_KEY: Record<string, string> = {
  super_admin: "super_admin",
  admin_hr: "entreprise",
  manager: "entreprise",
  rh: "entreprise",
  entreprise: "entreprise",
  client: "entreprise",
  apprenant: "apprenant",
  student: "apprenant",
  learner: "apprenant",
  particulier: "apprenant",
  formateur: "formateur",
  instructor: "formateur",
  mentor: "formateur",
  expert: "expert",
  praticien_bct: "praticien_bct",
  praticien: "praticien_bct",
  tuteur: "tuteur",
  tutor: "tuteur",
  admin: "ecole",
  ecole: "ecole",
  gestionnaire_ecole: "ecole",
  establishment: "ecole",
  club: "club",
  partenaire: "partenaire",
  salarie: "salarie",
  collaborateur: "salarie",
  collaborator: "salarie",
  employee: "salarie",
  care_patient: "patient",
  patient: "patient",
};

export function collectProfileRoleKeys(profile: ProfileRoutingInput | null): string[] {
  const keys = new Set<string>();
  if (!profile) return [];

  for (const raw of [profile.role, profile.role_type]) {
    const n = normalize(raw);
    if (n) keys.add(n);
  }

  if (Array.isArray(profile.roles)) {
    for (const r of profile.roles) {
      const n = normalize(r);
      if (n) keys.add(n);
    }
  }

  return [...keys];
}

function addSpace(spaces: DashboardSpace[], seen: Set<string>, key: string) {
  const space = SPACE_BY_KEY[key];
  if (!space || seen.has(space.href)) return;
  seen.add(space.href);
  spaces.push(space);
}

export function spacesFromRoleKeys(roleKeys: string[], profile: ProfileRoutingInput | null): DashboardSpace[] {
  const spaces: DashboardSpace[] = [];
  const seen = new Set<string>();

  if (profile && profileRolesIndicateSchoolDashboard(profile.role, profile.role_type)) {
    addSpace(spaces, seen, "ecole");
  }

  const isB2bHr = roleKeys.some((k) => ["admin_hr", "entreprise", "rh", "client"].includes(k));
  for (const rk of roleKeys) {
    if (rk === "admin" && isB2bHr) {
      addSpace(spaces, seen, "entreprise");
      continue;
    }
    const spaceKey = ROLE_TO_SPACE_KEY[rk];
    if (spaceKey) addSpace(spaces, seen, spaceKey);
  }

  const hasSchool = Boolean(profile?.school_id);
  const isStudentish = roleKeys.some((k) =>
    ["student", "apprenant", "learner", "particulier"].includes(k),
  );
  if (isStudentish && hasSchool) {
    addSpace(spaces, seen, "student_lms");
  }

  return spaces;
}

export async function resolveDashboardSpaces(
  service: SupabaseClient,
  userId: string,
  email: string | null | undefined,
  profile: ProfileRoutingInput | null,
): Promise<{ spaces: DashboardSpace[]; isDemo: boolean }> {
  const roleKeys = collectProfileRoleKeys(profile);
  const isDemo = roleKeys.includes("demo");

  const { data: superRow } = await service
    .from("super_admins")
    .select("user_id")
    .eq("user_id", userId)
    .eq("is_active", true)
    .maybeSingle();
  const listedSuper = Boolean(superRow);

  if (
    isCarePatientAccount(profile?.role, profile?.role_type) &&
    !listedSuper &&
    !isByoundCarePraticienEmail(email)
  ) {
    return { spaces: [SPACE_BY_KEY.patient], isDemo: false };
  }

  const spaces: DashboardSpace[] = [];
  const seen = new Set<string>();

  if (listedSuper) addSpace(spaces, seen, "super_admin");

  for (const space of spacesFromRoleKeys(roleKeys, profile)) {
    if (!seen.has(space.href)) {
      seen.add(space.href);
      spaces.push(space);
    }
  }

  const ORG_MEMBERSHIP_ENTREPRISE_ROLES = new Set([
    "admin",
    "admin_hr",
    "rh",
    "manager",
    "entreprise",
    "owner",
  ]);

  const expertById = service.from("experts").select("id,is_care_expert").eq("id", userId).maybeSingle();
  const expertByEmail = email
    ? service.from("experts").select("id,is_care_expert").ilike("email", email).maybeSingle()
    : Promise.resolve({ data: null });
  const [{ data: expertByIdRow }, { data: expertByEmailRow }, { data: praticienRow }, { data: userRoleRows }, membershipsResult] =
    await Promise.all([
      expertById,
      expertByEmail,
      service.from("praticiens_bct").select("id").eq("user_id", userId).maybeSingle(),
      service.from("user_roles").select("role").eq("user_id", userId),
      service.from("org_memberships").select("role").eq("user_id", userId),
    ]);
  const expertRow = expertByIdRow ?? expertByEmailRow;

  if (expertRow) addSpace(spaces, seen, "expert");
  if (
    praticienRow ||
    Boolean((expertRow as { is_care_expert?: boolean | null } | null)?.is_care_expert) ||
    isByoundCarePraticienEmail(email)
  ) {
    addSpace(spaces, seen, "praticien_bct");
  }

  // Rôles cumulatifs (ex. collaborateur + tuteur)
  for (const row of userRoleRows ?? []) {
    const rk = String((row as { role?: string }).role ?? "")
      .trim()
      .toLowerCase();
    const spaceKey = ROLE_TO_SPACE_KEY[rk];
    if (spaceKey) addSpace(spaces, seen, spaceKey);
  }

  for (const row of membershipsResult.data ?? []) {
    const rk = String((row as { role?: string }).role ?? "")
      .trim()
      .toLowerCase();
    if (ORG_MEMBERSHIP_ENTREPRISE_ROLES.has(rk)) {
      addSpace(spaces, seen, "entreprise");
    }
  }

  return { spaces, isDemo };
}

/** Destination unique pour login / callback (priorité la plus élevée). */
export function pickPrimaryDestination(spaces: DashboardSpace[]): string | null {
  const priority = [
    "/super",
    "/dashboard/entreprise",
    "/dashboard/praticien",
    "/dashboard/expert",
    "/dashboard/formateur",
    "/dashboard/ecole",
    "/dashboard/tuteur",
    "/dashboard/salarie",
    "/dashboard/patient",
    "/dashboard/apprenant",
    "/dashboard/student/learning",
    "/dashboard/club",
    "/dashboard/partenaire",
  ];
  for (const href of priority) {
    if (spaces.some((s) => s.href === href)) return href;
  }
  return spaces[0]?.href ?? null;
}
