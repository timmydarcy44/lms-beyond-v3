import { NextRequest, NextResponse } from "next/server";
import { isEntrepriseManagerRole } from "@/lib/auth/entreprise-manager-role";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import {
  buildLearnerPreviewCookie,
  LEARNER_PREVIEW_COOKIE,
  LEARNER_PREVIEW_RETURN_COOKIE,
  safePreviewReturnTo,
} from "@/lib/control/learner-preview";
import { isBtocRole } from "@/lib/control/btoc-client-file";
import { splitPersonName } from "@/lib/apprenant/display-first-name";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";


export const dynamic = "force-dynamic";

function isSalarieProfile(role: string | null | undefined, roleType: string | null | undefined) {
  const r = String(role ?? "").toLowerCase();
  const rt = String(roleType ?? "").toLowerCase();
  return rt === "salarie" || rt === "collaborateur" || r === "salarie";
}

function isSchoolLearnerProfile(role: string | null | undefined, roleType: string | null | undefined) {
  const r = String(role ?? "").toLowerCase();
  const rt = String(roleType ?? "").toLowerCase();
  return ["learner", "student", "apprenant"].includes(r) || rt === "apprenant";
}

export async function GET() {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const supabase = await getServerClient();
  if (!supabase) return NextResponse.json({ active: false }, { status: 200 });
  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    return NextResponse.json({ active: false }, { status: 200 });
  }
  const { readLearnerPreviewContext } = await import("@/lib/control/learner-preview");
  const preview = await readLearnerPreviewContext();
  if (!preview || preview.expired || preview.staffId !== data.user.id) {
    return NextResponse.json({ active: false });
  }
  const service = getServiceRoleClient();
  let firstName: string | null = null;
  let lastName: string | null = null;
  let email: string | null = null;
  let avatarUrl: string | null = null;
  let space: "apprenant" | "salarie" | "tuteur" = "apprenant";
  if (service) {
    const { data: target } = await service
      .from("profiles")
      .select("first_name, last_name, full_name, email, avatar_url, role, role_type")
      .eq("id", preview.targetUserId)
      .maybeSingle();
    if (target) {
      const split = splitPersonName(
        String(target.full_name ?? "").trim() || preview.targetName,
      );
      firstName = target.first_name ? String(target.first_name) : split.firstName || null;
      lastName = target.last_name ? String(target.last_name) : split.lastName || null;
      email = target.email ? String(target.email) : null;
      avatarUrl =
        "avatar_url" in target && target.avatar_url ? String(target.avatar_url) : null;
      if (["tutor", "tuteur"].includes(String(target.role ?? "").toLowerCase())) space = "tuteur";
      else if (isSalarieProfile(target.role, target.role_type)) space = "salarie";
    }
  }
  return NextResponse.json({
    active: true,
    targetUserId: preview.targetUserId,
    targetName: preview.targetName,
    firstName,
    lastName,
    email,
    avatarUrl,
    space,
    expiresAt: preview.exp,
  });
}

export async function POST(request: NextRequest) {
  const _sa = await requireSuperAdmin();
  if (!_sa.ok) return _sa.response;
  const supabase = await getServerClient();
  if (!supabase) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user || isJadeDemoEmail(user.email) || !(await isSuperAdmin())) {
    return NextResponse.json({ error: "Réservé au staff Byound" }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    userId?: string;
    space?: string;
    returnTo?: string;
  };
  const userId = String(body.userId ?? "").trim();
  if (!userId) return NextResponse.json({ error: "userId requis" }, { status: 400 });

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });

  const { data: profile } = await service
    .from("profiles")
    .select("id, email, full_name, first_name, last_name, role, role_type, company_id")
    .eq("id", userId)
    .maybeSingle();
  if (!profile) return NextResponse.json({ error: "Profil introuvable" }, { status: 404 });

  const role = (profile as { role?: string }).role;
  const roleType = (profile as { role_type?: string | null }).role_type;
  const companyId = String((profile as { company_id?: string | null }).company_id ?? "").trim();

  const targetName =
    [profile.first_name, profile.last_name].filter(Boolean).join(" ").trim() ||
    String(profile.full_name ?? profile.email ?? "Collaborateur");

  // Admin / RH : ouvrir l’espace entreprise (pas l’UI salarié).
  if (isEntrepriseManagerRole(role, roleType)) {
    let orgId = companyId;
    if (!orgId) {
      const { data: emp } = await service
        .from("employees")
        .select("company_id")
        .eq("profile_id", userId)
        .limit(1)
        .maybeSingle();
      orgId = String((emp as { company_id?: string } | null)?.company_id ?? "").trim();
    }
    if (!orgId) {
      const { data: membership } = await service
        .from("org_memberships")
        .select("org_id")
        .eq("user_id", userId)
        .limit(1)
        .maybeSingle();
      orgId = String((membership as { org_id?: string } | null)?.org_id ?? "").trim();
    }
    return NextResponse.json({
      ok: true,
      targetUserId: userId,
      targetName,
      href: "/dashboard/entreprise",
      space: "entreprise",
      orgId: orgId || null,
      needsOrgImpersonation: Boolean(orgId),
    });
  }

  const wantTuteur = String(body.space ?? "").toLowerCase() === "tuteur" || ["tutor", "tuteur"].includes(String(role ?? "").toLowerCase());
  if (wantTuteur && String(body.space ?? "").toLowerCase() === "tuteur") {
    const cookie = await buildLearnerPreviewCookie({
      staffId: user.id,
      targetUserId: userId,
      targetName,
    });
    if (!cookie) {
      return NextResponse.json({ error: "Secret d'accompagnement manquant" }, { status: 503 });
    }
    await service.from("cfa_audit_events").insert({
      actor_id: user.id,
      action: "tutor_space_preview",
      new_value: userId,
    });
    const response = NextResponse.json({
      ok: true,
      targetUserId: userId,
      targetName,
      href: "/dashboard/tuteur",
      space: "tuteur",
    });
    response.cookies.set(LEARNER_PREVIEW_COOKIE, cookie.token, cookie.options);
    return response;
  }

  const wantSalarie = String(body.space ?? "").toLowerCase() === "salarie" || isSalarieProfile(role, roleType);
  const allowBtoc = isBtocRole(role, roleType);
  const allowSchoolLearner =
    String(body.space ?? "").toLowerCase() === "apprenant" || isSchoolLearnerProfile(role, roleType);
  if (!wantSalarie && !allowBtoc && !allowSchoolLearner) {
    return NextResponse.json(
      { error: "Réservé aux clients BtoC / apprenants, collaborateurs salariés ou tuteurs" },
      { status: 400 },
    );
  }

  const cookie = await buildLearnerPreviewCookie({
    staffId: user.id,
    targetUserId: userId,
    targetName,
  });
  if (!cookie) {
    return NextResponse.json({ error: "Secret d'accompagnement manquant" }, { status: 503 });
  }

  const href = wantSalarie ? "/dashboard/salarie" : "/dashboard/apprenant";
  const response = NextResponse.json({
    ok: true,
    targetUserId: userId,
    targetName,
    href,
    space: wantSalarie ? "salarie" : "apprenant",
  });
  response.cookies.set(LEARNER_PREVIEW_COOKIE, cookie.token, cookie.options);
  const returnTo = safePreviewReturnTo(body.returnTo);
  if (returnTo) {
    response.cookies.set(LEARNER_PREVIEW_RETURN_COOKIE, returnTo, cookie.options);
  }
  return response;
}
