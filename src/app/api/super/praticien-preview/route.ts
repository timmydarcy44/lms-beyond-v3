import { NextRequest, NextResponse } from "next/server";
import { isSuperAdmin } from "@/lib/auth/super-admin";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import { IMPERSONATION_COOKIE, LEARNER_PREVIEW_COOKIE, LEARNER_PREVIEW_RETURN_COOKIE } from "@/lib/control/constants";
import {
  buildPraticienPreviewCookie,
  PRATICIEN_PREVIEW_COOKIE,
  PRATICIEN_PREVIEW_RETURN_COOKIE,
  safePraticienPreviewHref,
  safePraticienPreviewReturnTo,
} from "@/lib/control/praticien-preview";
import { PRATICIEN_DASHBOARD_PATH } from "@/lib/care/grant-praticien-access";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const gate = await requireSuperAdmin();
  if (!gate.ok) return gate.response;
  const supabase = await getServerClient();
  if (!supabase) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user || isJadeDemoEmail(user.email) || !(await isSuperAdmin())) {
    return NextResponse.json({ error: "Réservé au staff Byound" }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as { expertId?: string; returnTo?: string; href?: string };
  const expertId = String(body.expertId ?? "").trim();
  if (!expertId) return NextResponse.json({ error: "expertId requis" }, { status: 400 });

  const service = getServiceRoleClient();
  if (!service) return NextResponse.json({ error: "Service indisponible" }, { status: 503 });
  const { data: expert } = await service
    .from("experts")
    .select("id, first_name, last_name, email, is_care_expert")
    .eq("id", expertId)
    .maybeSingle();
  if (!expert) return NextResponse.json({ error: "Praticien introuvable" }, { status: 404 });
  if (expert.is_care_expert !== true) {
    return NextResponse.json({ error: "Ce profil n’a pas l’accès Care / praticien." }, { status: 400 });
  }

  const expertName =
    [expert.first_name, expert.last_name].filter(Boolean).join(" ").trim() || String(expert.email ?? "Praticien");
  const cookie = await buildPraticienPreviewCookie({
    staffId: user.id,
    expertId,
    expertName,
    expertEmail: expert.email ? String(expert.email) : null,
  });
  if (!cookie) return NextResponse.json({ error: "Secret d'accompagnement manquant" }, { status: 503 });

  const response = NextResponse.json({
    ok: true,
    expertId,
    expertName,
    href: safePraticienPreviewHref(body.href ?? PRATICIEN_DASHBOARD_PATH),
  });
  const clear = { ...cookie.options, maxAge: 0 };
  response.cookies.set(IMPERSONATION_COOKIE, "", clear);
  response.cookies.set(LEARNER_PREVIEW_COOKIE, "", clear);
  response.cookies.set(LEARNER_PREVIEW_RETURN_COOKIE, "", clear);
  response.cookies.set(PRATICIEN_PREVIEW_COOKIE, cookie.token, cookie.options);
  const returnTo = safePraticienPreviewReturnTo(body.returnTo) ?? "/super/care/praticiens";
  response.cookies.set(PRATICIEN_PREVIEW_RETURN_COOKIE, returnTo, cookie.options);
  return response;
}
