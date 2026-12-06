import { NextResponse } from "next/server";
import {
  pickPrimaryDestination,
  resolveDashboardSpaces,
  type ProfileRoutingInput,
} from "@/lib/auth/dashboard-routing";
import { resolveDestinationFromProfile } from "@/lib/auth/post-login-redirect";
import {
  lastSpaceFromCookieHeader,
  pickLastOrPrimarySpace,
  safeWelcomeNext,
  welcomeFirstName,
  welcomeInitials,
  welcomeSpaceLabel,
} from "@/lib/auth/welcome-space";
import { getServerClient, getServiceRoleClientOrFallback } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const supabase = await getServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Nous n’avons pas trouvé votre espace." }, { status: 401 });
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Nous n’avons pas trouvé votre espace." }, { status: 401 });
  }

  const service = await getServiceRoleClientOrFallback();
  if (!service) {
    return NextResponse.json({ error: "Nous n’avons pas trouvé votre espace." }, { status: 503 });
  }

  const { data: profileRow } = await service
    .from("profiles")
    .select("id, email, role, role_type, school_id, company_id, first_name, last_name, avatar_url, created_at")
    .eq("id", user.id)
    .maybeSingle();

  let profile = profileRow as
    | (ProfileRoutingInput & {
        first_name?: string | null;
        last_name?: string | null;
        avatar_url?: string | null;
        created_at?: string | null;
      })
    | null;

  const emailValue = String(profile?.email ?? user.email ?? "").trim().toLowerCase();
  if (!profile && emailValue) {
    const { data: byEmail } = await service
      .from("profiles")
      .select("id, email, role, role_type, school_id, company_id, first_name, last_name, avatar_url, created_at")
      .eq("email", emailValue)
      .limit(10);
    const rows = (byEmail as typeof profile[] | null) ?? [];
    profile = rows.find((row) => String(row?.id ?? "") === user.id) ?? rows[0] ?? null;
  }

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const firstName = welcomeFirstName({
    profileFirstName: profile?.first_name,
    metadataFirstName: typeof meta.first_name === "string" ? meta.first_name : null,
    metadataGivenName: typeof meta.given_name === "string" ? meta.given_name : null,
    metadataPrenom: typeof meta.prenom === "string" ? meta.prenom : null,
  });
  const lastName = String(profile?.last_name ?? (typeof meta.last_name === "string" ? meta.last_name : "")).trim() || null;
  const avatarUrl = String(profile?.avatar_url ?? "").trim() || null;

  let companyName: string | null = null;
  const companyId = String(profile?.company_id ?? "").trim();
  if (companyId) {
    const company = await service.from("companies").select("name, organization_id").eq("id", companyId).maybeSingle();
    companyName = String(company.data?.name ?? "").trim() || null;
    const orgId = String(company.data?.organization_id ?? "").trim();
    if (!companyName && orgId) {
      const org = await service.from("organizations").select("name").eq("id", orgId).maybeSingle();
      companyName = String(org.data?.name ?? "").trim() || null;
    }
  }

  const roleDestination = resolveDestinationFromProfile(
    profile ? { ...profile, email: profile.email ?? emailValue } : emailValue ? { email: emailValue } : null,
  );
  const { spaces } = await resolveDashboardSpaces(service, user.id, emailValue, profile);
  const hrefs = [...new Set(spaces.map((space) => space.href))];
  const requested = safeWelcomeNext(new URL(request.url).searchParams.get("next"));
  const last = lastSpaceFromCookieHeader(request.headers.get("cookie"));
  const destination =
    (requested && (hrefs.includes(requested) || requested.startsWith("/super")) ? requested : null) ||
    pickLastOrPrimarySpace(hrefs, last, roleDestination ?? pickPrimaryDestination(spaces));

  if (!destination) {
    console.error("[auth/welcome] no space", { userId: user.id });
    return NextResponse.json({ error: "Nous n’avons pas trouvé votre espace." }, { status: 404 });
  }

  const createdAt = Date.parse(String(profile?.created_at || user.created_at || ""));
  const returning = Number.isFinite(createdAt) && Date.now() - createdAt > 12 * 60 * 60 * 1000;

  return NextResponse.json({
    userId: user.id,
    firstName,
    initials: welcomeInitials(firstName, lastName),
    avatarUrl,
    returning,
    destination,
    spaceLabel: welcomeSpaceLabel(destination, companyName),
  });
}
