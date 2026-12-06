import { NextResponse } from "next/server";
import { resolveDashboardSpaces, type ProfileRoutingInput } from "@/lib/auth/dashboard-routing";
import { resolveDestinationFromProfile } from "@/lib/auth/post-login-redirect";
import {
  canServeClubPartenaireDashboards,
  isClubDashboardPath,
  isPartenaireDashboardPath,
} from "@/lib/auth/beyond-center-host";
import { isSuperAdminEmailAllowlisted } from "@/lib/auth/super-admin-email-allowlist";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import { afterSuccessfulAuth } from "@/lib/cfa/sync-tutor-assignment";
import { pickPostLoginDestination } from "@/lib/auth/pick-post-login-destination";
import { lastSpaceFromCookieHeader } from "@/lib/auth/welcome-space";
import { getRequestAuthUser } from "@/lib/auth/request-user";
import { getServiceRoleClient, getServiceRoleClientOrFallback } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const user = await getRequestAuthUser(request);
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
  const loginEmail = String(user.email ?? "").trim().toLowerCase();
  const emailValue = loginEmail || String(profileById?.email ?? "").trim().toLowerCase();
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
    isSuperAdminEmailAllowlisted(loginEmail) ||
    isJadeDemoEmail(loginEmail) ||
    isSuperAdminEmailAllowlisted(profile?.email) ||
    isJadeDemoEmail(profile?.email);
  const isClubPartenaireHref = (href: string) =>
    isClubDashboardPath(href) || isPartenaireDashboardPath(href);

  const roleDestination = resolveDestinationFromProfile({
    role: profile?.role,
    role_type: profile?.role_type,
    company_id: profile?.company_id,
    email: loginEmail || profile?.email || emailValue,
  });
  if (roleDestination && (clubPartenaireEnabled || !isClubPartenaireHref(roleDestination))) {
    return NextResponse.json({ destination: roleDestination });
  }

  const { spaces } = await resolveDashboardSpaces(service, user.id, emailValue, profile);
  const visibleSpaces = clubPartenaireEnabled
    ? spaces
    : spaces.filter((space) => !isClubPartenaireHref(space.href));

  const destination = pickPostLoginDestination({
    roleDestination: null,
    hrefs: visibleSpaces.map((space) => space.href),
    lastUsed: lastSpaceFromCookieHeader(request.headers.get("cookie")),
    isSuperAdmin: isSuperAdminEmailAllowlisted(loginEmail) || isSuperAdminEmailAllowlisted(profile?.email),
  });
  return NextResponse.json({ destination: destination ?? "/dashboard" });
}
