import { NextResponse } from "next/server";
import {
  pickPrimaryDestination,
  resolveDashboardSpaces,
  type ProfileRoutingInput,
} from "@/lib/auth/dashboard-routing";
import { resolveDestinationFromProfile } from "@/lib/auth/post-login-redirect";
import { isSuperAdminEmailAllowlisted } from "@/lib/auth/super-admin-email-allowlist";
import { isUuid } from "@/lib/ids/uuid";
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

const PROFILE_SELECT =
  "id, email, role, role_type, school_id, company_id, first_name, last_name, avatar_url, created_at";
const PROFILE_SELECT_MIN = "id, email, role, role_type, school_id, company_id, first_name, last_name";

type WelcomeProfile = ProfileRoutingInput & {
  first_name?: string | null;
  last_name?: string | null;
  avatar_url?: string | null;
  created_at?: string | null;
};

function payload(input: {
  userId: string;
  firstName: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  returning?: boolean;
  destination: string;
  companyName?: string | null;
}) {
  return {
    userId: input.userId,
    firstName: input.firstName,
    initials: welcomeInitials(input.firstName, input.lastName ?? null),
    avatarUrl: input.avatarUrl ?? null,
    returning: input.returning ?? true,
    destination: input.destination,
    spaceLabel: welcomeSpaceLabel(input.destination, input.companyName ?? null),
  };
}

export async function GET(request: Request) {
  let userId = "";
  let emailValue = "";
  try {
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
    userId = user.id;
    emailValue = String(user.email ?? "").trim().toLowerCase();

    const service = await getServiceRoleClientOrFallback();
    if (!service) {
      if (isSuperAdminEmailAllowlisted(emailValue)) {
        return NextResponse.json(payload({ userId, firstName: null, destination: "/super" }));
      }
      return NextResponse.json({ error: "Nous n’avons pas trouvé votre espace." }, { status: 503 });
    }

    const firstTry = await service.from("profiles").select(PROFILE_SELECT).eq("id", user.id).maybeSingle();
    const profileRes = firstTry.error
      ? await service.from("profiles").select(PROFILE_SELECT_MIN).eq("id", user.id).maybeSingle()
      : firstTry;

    let profile = (profileRes.data as WelcomeProfile | null) ?? null;
    emailValue = String(profile?.email ?? user.email ?? "").trim().toLowerCase();
    if (!profile && emailValue) {
      const { data: byEmail } = await service
        .from("profiles")
        .select(PROFILE_SELECT_MIN)
        .eq("email", emailValue)
        .limit(10);
      const rows = (byEmail as WelcomeProfile[] | null) ?? [];
      profile = rows.find((row) => String(row?.id ?? "") === user.id) ?? rows[0] ?? null;
    }

    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const firstName = welcomeFirstName({
      profileFirstName: profile?.first_name,
      metadataFirstName: typeof meta.first_name === "string" ? meta.first_name : null,
      metadataGivenName: typeof meta.given_name === "string" ? meta.given_name : null,
      metadataPrenom: typeof meta.prenom === "string" ? meta.prenom : null,
    });
    const lastName =
      String(profile?.last_name ?? (typeof meta.last_name === "string" ? meta.last_name : "")).trim() || null;
    const avatarUrl = String(profile?.avatar_url ?? "").trim() || null;

    let companyName: string | null = null;
    const companyId = String(profile?.company_id ?? "").trim();
    if (isUuid(companyId)) {
      const company = await service.from("companies").select("name, organization_id").eq("id", companyId).maybeSingle();
      companyName = String(company.data?.name ?? "").trim() || null;
      const orgId = String(company.data?.organization_id ?? "").trim();
      if (!companyName && isUuid(orgId)) {
        const org = await service.from("organizations").select("name").eq("id", orgId).maybeSingle();
        companyName = String(org.data?.name ?? "").trim() || null;
      }
    }

    const roleDestination = resolveDestinationFromProfile(
      profile ? { ...profile, email: profile.email ?? emailValue } : emailValue ? { email: emailValue } : null,
    );
    let hrefs: string[] = [];
    let primary: string | null = roleDestination;
    try {
      const { spaces } = await resolveDashboardSpaces(service, user.id, emailValue, profile);
      hrefs = [...new Set(spaces.map((space) => space.href))];
      primary = roleDestination ?? pickPrimaryDestination(spaces);
    } catch (error) {
      console.error("[auth/welcome] spaces", error);
    }
    const requested = safeWelcomeNext(new URL(request.url).searchParams.get("next"));
    const last = lastSpaceFromCookieHeader(request.headers.get("cookie"));
    const destination =
      (requested && (hrefs.includes(requested) || requested.startsWith("/super") || requested.startsWith("/dashboard"))
        ? requested
        : null) ||
      pickLastOrPrimarySpace(hrefs, last, primary) ||
      (isSuperAdminEmailAllowlisted(emailValue) ? "/super" : null) ||
      roleDestination ||
      hrefs[0] ||
      null;

    if (!destination) {
      console.error("[auth/welcome] no space", { userId: user.id });
      return NextResponse.json({ error: "Nous n’avons pas trouvé votre espace." }, { status: 404 });
    }

    const createdAt = Date.parse(String(profile?.created_at || user.created_at || ""));
    const returning = Number.isFinite(createdAt) && Date.now() - createdAt > 12 * 60 * 60 * 1000;

    return NextResponse.json(
      payload({
        userId: user.id,
        firstName,
        lastName,
        avatarUrl,
        returning,
        destination,
        companyName,
      }),
    );
  } catch (error) {
    console.error("[auth/welcome]", error);
    if (isSuperAdminEmailAllowlisted(emailValue) && userId) {
      return NextResponse.json(payload({ userId, firstName: null, destination: "/super" }));
    }
    return NextResponse.json({ error: "Nous n’avons pas trouvé votre espace." }, { status: 500 });
  }
}
