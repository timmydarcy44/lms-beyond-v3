import { NextResponse } from "next/server";
import {
  pickPrimaryDestination,
  resolveDashboardSpaces,
  type ProfileRoutingInput,
} from "@/lib/auth/dashboard-routing";
import { resolveDestinationFromProfile } from "@/lib/auth/post-login-redirect";
import {
  canServeClubPartenaireDashboards,
  isClubDashboardPath,
  isPartenaireDashboardPath,
} from "@/lib/auth/beyond-center-host";
import { isSuperAdminEmailAllowlisted } from "@/lib/auth/super-admin-email-allowlist";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import { afterSuccessfulAuth } from "@/lib/cfa/sync-tutor-assignment";
import { lastSpaceFromCookieHeader, pickLastOrPrimarySpace } from "@/lib/auth/welcome-space";
import { getServerClient, getServiceRoleClient, getServiceRoleClientOrFallback } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await getServerClient();
  if (!supabase) {
    return NextResponse.json({ destination: "/dashboard" });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ destination: "/login" });
  }

  await request.json().catch(() => ({}));
  const service = await getServiceRoleClientOrFallback();
  if (!service) {
    return NextResponse.json({ destination: "/dashboard" });
  }

  const activationDb = getServiceRoleClient();
  if (activationDb) {
    await afterSuccessfulAuth(activationDb, { userId: user.id, email: user.email }).catch((error) => {
      console.error("[resolve-destination] tutor activation", error);
    });
  }

  const { data: profileById } = await service
    .from("profiles")
    .select("id, email, role, role_type, school_id, company_id")
    .eq("id", user.id)
    .maybeSingle();

  let profile = profileById as ProfileRoutingInput | null;
  const emailValue = String(profileById?.email ?? user.email ?? "").trim().toLowerCase();
  if (!profile && emailValue) {
    const { data: profileByEmail } = await service
      .from("profiles")
      .select("id, email, role, role_type, school_id, company_id")
      .eq("email", emailValue)
      .limit(10);
    const rows = (profileByEmail as ProfileRoutingInput[] | null) ?? [];
    profile = rows.find((row) => String(row.id ?? "") === user.id) ?? rows[0] ?? null;
  }

  const host = request.headers.get("host");
  const clubPartenaireEnabled =
    canServeClubPartenaireDashboards(host) ||
    isSuperAdminEmailAllowlisted(emailValue) ||
    isJadeDemoEmail(emailValue) ||
    isSuperAdminEmailAllowlisted(profile?.email) ||
    isJadeDemoEmail(profile?.email);
  const isClubPartenaireHref = (href: string) =>
    isClubDashboardPath(href) || isPartenaireDashboardPath(href);

  const roleDestination = resolveDestinationFromProfile(
    profile ? { ...profile, email: profile.email ?? emailValue } : emailValue ? { email: emailValue } : null,
  );
  if (roleDestination && (clubPartenaireEnabled || !isClubPartenaireHref(roleDestination))) {
    return NextResponse.json({ destination: roleDestination });
  }

  const { spaces } = await resolveDashboardSpaces(service, user.id, emailValue, profile);
  const visibleSpaces = clubPartenaireEnabled
    ? spaces
    : spaces.filter((space) => !isClubPartenaireHref(space.href));

  if (visibleSpaces.length > 1) {
    const last = lastSpaceFromCookieHeader(request.headers.get("cookie"));
    const hrefs = visibleSpaces.map((space) => space.href);
    const destination = pickLastOrPrimarySpace(hrefs, last, pickPrimaryDestination(visibleSpaces));
    return NextResponse.json({ destination: destination ?? "/dashboard" });
  }

  if (visibleSpaces.length === 1) {
    return NextResponse.json({ destination: visibleSpaces[0].href });
  }

  const fallback = pickPrimaryDestination(visibleSpaces);
  return NextResponse.json({ destination: fallback ?? "/dashboard" });
}
