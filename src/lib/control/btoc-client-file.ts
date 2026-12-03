/**
 * Données fiche Client BtoC (Particulier) — Byound Control.
 * Réutilise catalog_access, enrollments, formation_dossiers / coffre quand disponibles.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { isCareAudience } from "@/lib/control/care-audience";
import {
  btocCommercialKind,
  titlesLookSame,
  type BtocCommercialKind,
} from "@/lib/control/btoc-commercial";
import { buildCoffreSnapshot, type CoffreSnapshot } from "@/lib/formation-documents/coffre";
import { looksLikeTestAccount } from "@/lib/control/test-account";

export type BtocFundingType = "fonds_propres" | "cpf" | "autre";

export type BtocFormationCard = {
  id: string;
  title: string;
  origin: "achat" | "assignee";
  /** Achat en ligne, offerte (mentionnée) ou vendue (défaut des assignations). */
  commercialKind: BtocCommercialKind;
  status: "non_commencee" | "en_cours" | "terminee";
  purchasedAt: string | null;
  priceTtc: number | null;
  paymentMethod: string | null;
  invoiceUrl: string | null;
  accessEndsAt: string | null;
  progressPct: number;
  courseId: string | null;
  dossierId: string | null;
  coverUrl: string | null;
};

export type BtocClientFile = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  fullName: string;
  phone: string | null;
  addressLine: string | null;
  postalCode: string | null;
  city: string | null;
  fundingType: BtocFundingType | null;
  createdAt: string | null;
  lastSignInAt: string | null;
  isTest: boolean;
  /** Visible uniquement référente handicap / super — jamais la nature. */
  adaptationNeedDeclared: boolean | null;
  canViewAdaptation: boolean;
  formations: BtocFormationCard[];
  coffres: Array<CoffreSnapshot & { formationTitle: string }>;
  progressAvgPct: number;
};

const BTOC_ROLES = new Set(["btoc", "particulier", "PARTICULIER"]);
const BTOC_LEARNER_ROLES = new Set([
  "learner",
  "student",
  "apprenant",
  "btoc",
  "particulier",
  "PARTICULIER",
]);

/**
 * Client online = apprenant / particulier qui achète des formations à l’unité.
 * Ignore tuteur, club, Care… même si `role_type` est (à tort) `particulier`.
 */
export function isBtocRole(
  role: string | null | undefined,
  roleType?: string | null,
  person?: { id?: string | null; email?: string | null; name?: string | null },
) {
  if (isCareAudience({ role, roleType, ...person })) return false;
  const r = String(role ?? "").trim();
  const rt = String(roleType ?? "").trim().toLowerCase();
  if (!BTOC_LEARNER_ROLES.has(r)) return false;
  if (BTOC_ROLES.has(r)) return true;
  return rt === "particulier" || rt === "btoc";
}

function splitName(fullName: string | null, email: string) {
  const raw = String(fullName ?? "").trim();
  if (!raw) {
    const local = email.split("@")[0] ?? "Client";
    return { firstName: local, lastName: null as string | null, fullName: local };
  }
  const parts = raw.split(/\s+/);
  return {
    firstName: parts[0] ?? raw,
    lastName: parts.length > 1 ? parts.slice(1).join(" ") : null,
    fullName: raw,
  };
}

function fundingOf(raw: unknown): BtocFundingType | null {
  const v = String(raw ?? "").trim();
  if (v === "fonds_propres" || v === "cpf" || v === "autre") return v;
  return null;
}

async function fetchLastSignIn(service: SupabaseClient, userId: string): Promise<string | null> {
  try {
    const { data, error } = await service.auth.admin.getUserById(userId);
    if (error) return null;
    return data.user?.last_sign_in_at ?? null;
  } catch {
    return null;
  }
}

type CatalogAccessRow = {
  id: string;
  catalog_item_id: string;
  granted_at: string | null;
  access_status: string | null;
  purchase_amount: number | null;
  grant_reason?: string | null;
  catalog_items: {
    id: string;
    title: string | null;
    price: number | null;
    content_id: string | null;
    cover_url?: string | null;
  } | null;
};

function emptyCard(
  partial: Omit<BtocFormationCard, "commercialKind"> & { commercialKind?: BtocCommercialKind },
): BtocFormationCard {
  return {
    ...partial,
    commercialKind:
      partial.commercialKind ??
      btocCommercialKind({ origin: partial.origin }),
  };
}

/**
 * Charge la fiche B2C. `canViewAdaptation` doit être calculé côté caller (RP / super).
 */
export async function loadBtocClientFile(
  service: SupabaseClient,
  userId: string,
  options?: { canViewAdaptation?: boolean },
): Promise<BtocClientFile | null> {
  const canViewAdaptation = options?.canViewAdaptation === true;

  let profileRes = await service
    .from("profiles")
    .select(
      "id, email, full_name, first_name, last_name, role, phone, created_at, address_line, postal_code, city, funding_type, is_test, rqth, skills_metadata",
    )
    .eq("id", userId)
    .maybeSingle();

  if (profileRes.error && /address_line|postal_code|funding_type|is_test|rqth|skills_metadata|column|schema cache/i.test(profileRes.error.message)) {
    profileRes = await service
      .from("profiles")
      .select("id, email, full_name, first_name, last_name, role, phone, created_at, skills_metadata")
      .eq("id", userId)
      .maybeSingle();
    if (profileRes.error && /skills_metadata|column|schema cache/i.test(profileRes.error.message)) {
      profileRes = await service
        .from("profiles")
        .select("id, email, full_name, first_name, last_name, role, phone, created_at")
        .eq("id", userId)
        .maybeSingle();
    }
  }

  const profile = profileRes.data as Record<string, unknown> | null;
  if (!profile) return null;

  const meta =
    profile.skills_metadata && typeof profile.skills_metadata === "object"
      ? (profile.skills_metadata as Record<string, unknown>)
      : {};
  const btocCoords =
    meta.btoc_coords && typeof meta.btoc_coords === "object"
      ? (meta.btoc_coords as Record<string, unknown>)
      : null;

  const email = String(profile.email ?? "");
  const names = splitName(
    [profile.first_name, profile.last_name].filter(Boolean).join(" ").trim() ||
      String(profile.full_name ?? ""),
    email,
  );

  const lastSignInAt = await fetchLastSignIn(service, userId);

  const formations: BtocFormationCard[] = [];

  let accessQuery = await service
    .from("catalog_access")
    .select(
      `
      id,
      catalog_item_id,
      granted_at,
      access_status,
      purchase_amount,
      grant_reason,
      catalog_items ( id, title, price, content_id )
    `,
    )
    .eq("user_id", userId)
    .in("access_status", ["purchased", "manually_granted"])
    .order("granted_at", { ascending: false });
  if (accessQuery.error && /grant_reason/i.test(accessQuery.error.message)) {
    accessQuery = await service
      .from("catalog_access")
      .select(
        `
        id,
        catalog_item_id,
        granted_at,
        access_status,
        purchase_amount,
        catalog_items ( id, title, price, content_id )
      `,
      )
      .eq("user_id", userId)
      .in("access_status", ["purchased", "manually_granted"])
      .order("granted_at", { ascending: false });
  }

  for (const row of (accessQuery.data ?? []) as unknown as CatalogAccessRow[]) {
    const item = row.catalog_items;
    const origin = row.access_status === "manually_granted" ? "assignee" : "achat";
    formations.push(
      emptyCard({
        id: row.id,
        title: item?.title?.trim() || "Formation",
        origin,
        commercialKind: btocCommercialKind({
          origin,
          grantReason: row.grant_reason ?? null,
        }),
        status: "en_cours",
        purchasedAt: row.granted_at,
        priceTtc: row.purchase_amount ?? item?.price ?? null,
        paymentMethod: origin === "achat" ? "Carte bancaire" : null,
        invoiceUrl: null,
        accessEndsAt: null,
        progressPct: 0,
        courseId: item?.content_id ?? null,
        dossierId: null,
        coverUrl: item?.cover_url ?? null,
      }),
    );
  }

  const { data: enrollments } = await service
    .from("enrollments")
    .select("id, course_id, created_at, courses ( id, title )")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(40);

  const knownCourseIds = new Set(formations.map((f) => f.courseId).filter(Boolean));
  for (const enr of enrollments ?? []) {
    const courseId = String((enr as { course_id?: string }).course_id ?? "");
    if (!courseId || knownCourseIds.has(courseId)) continue;
    const course = (enr as { courses?: { title?: string } | null }).courses;
    formations.push(
      emptyCard({
        id: `enrollment-${(enr as { id: string }).id}`,
        title: course?.title?.trim() || "Formation",
        origin: "assignee",
        status: "en_cours",
        purchasedAt: (enr as { created_at?: string | null }).created_at ?? null,
        priceTtc: null,
        paymentMethod: null,
        invoiceUrl: null,
        accessEndsAt: null,
        progressPct: 0,
        courseId,
        dossierId: null,
        coverUrl: null,
      }),
    );
  }

  // Progression LMS approximative via lesson_progress si dispo
  for (const formation of formations) {
    if (!formation.courseId) continue;
    const { data: lessons } = await service
      .from("lessons")
      .select("id")
      .eq("course_id", formation.courseId)
      .limit(200);
    const lessonIds = (lessons ?? []).map((l) => String((l as { id: string }).id));
    if (!lessonIds.length) continue;
    const { count: done } = await service
      .from("lesson_progress")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .in("lesson_id", lessonIds)
      .eq("completed", true);
    const total = lessonIds.length;
    const completed = done ?? 0;
    formation.progressPct = total > 0 ? Math.round((completed / total) * 100) : 0;
    if (formation.progressPct >= 100) formation.status = "terminee";
    else if (formation.progressPct <= 0) formation.status = "non_commencee";
    else formation.status = "en_cours";
  }

  // Dossiers / coffre liés au participant
  const coffres: Array<CoffreSnapshot & { formationTitle: string }> = [];
  const { data: participants } = await service
    .from("formation_participants")
    .select("id, dossier_id")
    .eq("profile_id", userId)
    .limit(20);

  const knownDossierIds = new Set(formations.map((f) => f.dossierId).filter(Boolean));

  for (const p of participants ?? []) {
    const dossierId = String((p as { dossier_id?: string }).dossier_id ?? "");
    if (!dossierId) continue;
    const snap = await buildCoffreSnapshot(service, dossierId);
    if (!snap) continue;
    const title = snap.course_title?.trim() || "Formation";
    coffres.push({ ...snap, formationTitle: title });

    const { data: dossierRow } = await service
      .from("formation_dossiers")
      .select("id, course_title, training_course_id, created_at, status, notes, amount_ht_cents, amount_tva_cents, amount_ttc_cents")
      .eq("id", dossierId)
      .maybeSingle();
    const notes = (dossierRow as { notes?: string | null } | null)?.notes ?? null;
    const amountHtCents =
      (dossierRow as { amount_ht_cents?: number | null } | null)?.amount_ht_cents ?? null;
    const amountTtcCents =
      (dossierRow as { amount_ttc_cents?: number | null } | null)?.amount_ttc_cents ?? null;
    const trainingCourseId =
      (dossierRow as { training_course_id?: string | null } | null)?.training_course_id ?? null;
    let lmsCourseId: string | null = null;
    let catalogEuros: number | null = null;
    if (trainingCourseId) {
      const { data: tc } = await service
        .from("training_courses")
        .select("lms_course_id, inter_price")
        .eq("id", trainingCourseId)
        .maybeSingle();
      lmsCourseId = (tc as { lms_course_id?: string | null } | null)?.lms_course_id ?? null;
      const inter = Number((tc as { inter_price?: number | null } | null)?.inter_price);
      if (Number.isFinite(inter) && inter > 0) catalogEuros = inter;
    }

    const match =
      formations.find((f) => f.dossierId === dossierId) ||
      formations.find((f) => !f.dossierId && titlesLookSame(f.title, title)) ||
      formations.find((f) => !f.dossierId && lmsCourseId && f.courseId === lmsCourseId);

    const commercialKind = btocCommercialKind({
      origin: "assignee",
      dossierNotes: notes,
    });
    const priceEuros =
      amountTtcCents != null && Number(amountTtcCents) > 0
        ? Number(amountTtcCents) / 100
        : amountHtCents != null && Number.isFinite(Number(amountHtCents))
          ? (Number(amountHtCents) * 1.2) / 100
          : catalogEuros != null
            ? catalogEuros * 1.2
            : null;

    if (match) {
      match.dossierId = dossierId;
      match.commercialKind = commercialKind;
      if (!match.courseId && (lmsCourseId || trainingCourseId)) {
        match.courseId = lmsCourseId ?? trainingCourseId;
      }
      if (match.priceTtc == null && priceEuros != null && commercialKind !== "offerte") {
        match.priceTtc = priceEuros;
      }
      if (commercialKind === "offerte") {
        match.paymentMethod = "Offerte";
        match.priceTtc = 0;
      } else if (match.origin !== "achat") {
        match.paymentMethod = "Vendue";
      }
      continue;
    }

    if (!knownDossierIds.has(dossierId)) {
      formations.push(
        emptyCard({
          id: `dossier-${dossierId}`,
          title,
          origin: "assignee",
          commercialKind,
          status:
            String((dossierRow as { status?: string } | null)?.status ?? "") === "cloture"
              ? "terminee"
              : "non_commencee",
          purchasedAt:
            (dossierRow as { created_at?: string | null } | null)?.created_at ?? null,
          priceTtc: commercialKind === "offerte" ? 0 : priceEuros,
          paymentMethod: commercialKind === "offerte" ? "Offerte" : "Vendue",
          invoiceUrl: null,
          accessEndsAt: null,
          progressPct: 0,
          courseId: lmsCourseId ?? trainingCourseId,
          dossierId,
          coverUrl: null,
        }),
      );
      knownDossierIds.add(dossierId);
    }
  }

  const progressAvgPct =
    formations.length > 0
      ? Math.round(formations.reduce((s, f) => s + f.progressPct, 0) / formations.length)
      : 0;

  // Suivi distanciel → lien live vers la fiche indicateurs LMS de l’apprenant
  for (const coffre of coffres) {
    coffre.items = coffre.items.map((item) => {
      if (item.key !== "suivi_lms") return item;
      const liveStatus =
        progressAvgPct >= 100 ? "ready" : progressAvgPct > 0 ? "partial" : "missing";
      return {
        ...item,
        status: item.status === "ready" ? "ready" : liveStatus,
        detail:
          progressAvgPct > 0
            ? `Progression LMS ${progressAvgPct} % · connexions & modules`
            : "Ouvrir le suivi live (connexions, temps, complétion)",
        actionHref: `/super/lms/suivi/${userId}`,
        actionLabel: "Voir le suivi LMS",
        // Plus d’upload PDF obligatoire : la preuve = indicateurs live
        kind: null,
      };
    });
    const countable = coffre.items.filter((i) => i.status !== "not_due");
    coffre.ready_count = countable.filter((i) => i.status === "ready").length;
    coffre.total_count = countable.length;
  }

  const adaptationNeedDeclared =
    canViewAdaptation && "rqth" in profile ? profile.rqth === true : null;

  const addressLine =
    (profile.address_line != null ? String(profile.address_line) : null) ||
    (btocCoords?.address_line != null ? String(btocCoords.address_line) : null);
  const postalCode =
    (profile.postal_code != null ? String(profile.postal_code) : null) ||
    (btocCoords?.postal_code != null ? String(btocCoords.postal_code) : null);
  const city =
    (profile.city != null ? String(profile.city) : null) ||
    (btocCoords?.city != null ? String(btocCoords.city) : null);
  const fundingType =
    fundingOf(profile.funding_type) || fundingOf(btocCoords?.funding_type ?? null);

  return {
    id: String(profile.id),
    email,
    firstName: names.firstName,
    lastName: names.lastName,
    fullName: names.fullName,
    phone: profile.phone != null ? String(profile.phone) : null,
    addressLine,
    postalCode,
    city,
    fundingType,
    createdAt: profile.created_at != null ? String(profile.created_at) : null,
    lastSignInAt,
    isTest:
      profile.is_test === true ||
      looksLikeTestAccount({ email, name: names.fullName, role: String(profile.role ?? "") }),
    adaptationNeedDeclared,
    canViewAdaptation,
    formations,
    coffres,
    progressAvgPct,
  };
}
