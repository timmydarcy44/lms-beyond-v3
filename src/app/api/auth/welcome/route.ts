import { NextResponse } from "next/server";
import {
  pickPreferredProfileForLogin,
  resolveDashboardSpaces,
  type ProfileRoutingInput,
} from "@/lib/auth/dashboard-routing";
import { resolveDestinationFromProfile } from "@/lib/auth/post-login-redirect";
import { isListedSuperAdminUser } from "@/lib/auth/super-admins-table";
import { isUuid } from "@/lib/ids/uuid";
import { pickPostLoginDestination } from "@/lib/auth/pick-post-login-destination";
import {
  lastSpaceFromCookieHeader,
  safeWelcomeNext,
  welcomeFirstName,
  welcomeInitials,
  welcomeLogoUrl,
  welcomeSpaceLabel,
} from "@/lib/auth/welcome-space";
import { getRequestAuthUser } from "@/lib/auth/request-user";
import { getServiceRoleClientOrFallback } from "@/lib/supabase/server";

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
  orgLogoUrl?: string | null;
  returning?: boolean;
  destination: string;
  companyName?: string | null;
}) {
  return {
    userId: input.userId,
    firstName: input.firstName,
    initials: welcomeInitials(input.firstName, input.lastName ?? null),
    avatarUrl: input.avatarUrl ?? null,
    orgLogoUrl: input.orgLogoUrl ?? null,
    returning: input.returning ?? true,
    destination: input.destination,
    spaceLabel: welcomeSpaceLabel(input.destination, input.companyName ?? null),
  };
}

export async function GET(request: Request) {
  let userId = "";
  let emailValue = "";
  try {
    const user = await getRequestAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: "Nous n’avons pas trouvé votre espace." }, { status: 401 });
    }
    userId = user.id;
    const loginEmail = String(user.email ?? "").trim().toLowerCase();
    emailValue = loginEmail;

    const service = await getServiceRoleClientOrFallback();
    if (!service) {
      return NextResponse.json({ error: "Nous n’avons pas trouvé votre espace." }, { status: 503 });
    }
    const listedSuper = await isListedSuperAdminUser(service, user.id);

    const firstTry = await service.from("profiles").select(PROFILE_SELECT).eq("id", user.id).maybeSingle();
    const profileRes = firstTry.error
      ? await service.from("profiles").select(PROFILE_SELECT_MIN).eq("id", user.id).maybeSingle()
      : firstTry;

    let profile = (profileRes.data as WelcomeProfile | null) ?? null;
    emailValue = loginEmail || String(profile?.email ?? "").trim().toLowerCase();
    if (emailValue) {
      const { data: byEmail } = await service
        .from("profiles")
        .select(PROFILE_SELECT_MIN)
        .eq("email", emailValue)
        .limit(10);
      const rows = (byEmail as WelcomeProfile[] | null) ?? [];
      const preferred = pickPreferredProfileForLogin(user.id, rows);
      if (preferred) {
        if (!profile) {
          profile = preferred;
        } else if (preferred.id !== profile.id) {
          profile = {
            ...profile,
            role: preferred.role ?? profile.role,
            role_type: preferred.role_type ?? profile.role_type,
            company_id: preferred.company_id ?? profile.company_id,
          };
        }
      }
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
    let orgLogoUrl: string | null = null;
    const companyId = String(profile?.company_id ?? "").trim();
    if (isUuid(companyId)) {
      const orgDirect = await service.from("organizations").select("name, logo_url").eq("id", companyId).maybeSingle();
      if (!orgDirect.error && orgDirect.data) {
        companyName = String(orgDirect.data.name ?? "").trim() || null;
        orgLogoUrl = String(orgDirect.data.logo_url ?? "").trim() || null;
      } else {
        const company = await service.from("companies").select("name, organization_id").eq("id", companyId).maybeSingle();
        companyName = String(company.data?.name ?? "").trim() || null;
        const orgId = String(company.data?.organization_id ?? "").trim();
        if (isUuid(orgId)) {
          const org = await service.from("organizations").select("name, logo_url").eq("id", orgId).maybeSingle();
          companyName = companyName || String(org.data?.name ?? "").trim() || null;
          orgLogoUrl = String(org.data?.logo_url ?? "").trim() || null;
        }
      }
    }

    const roleDestination = resolveDestinationFromProfile({
      role: profile?.role,
      role_type: profile?.role_type,
      company_id: profile?.company_id,
      email: loginEmail || profile?.email || emailValue,
    }, listedSuper);
    let hrefs: string[] = [];
    try {
      const { spaces } = await resolveDashboardSpaces(service, user.id, emailValue, profile);
      hrefs = [...new Set(spaces.map((space) => space.href))];
    } catch (error) {
      console.error("[auth/welcome] spaces", error);
    }
    const requested = safeWelcomeNext(new URL(request.url).searchParams.get("next"));
    const last = lastSpaceFromCookieHeader(request.headers.get("cookie"));
    const destination = pickPostLoginDestination({
      roleDestination,
      hrefs,
      requested,
      lastUsed: last,
      isSuperAdmin: listedSuper,
    });

    const resolved =
      destination ??
      (listedSuper ? "/super" : "/dashboard");

    const createdAt = Date.parse(String(profile?.created_at || user.created_at || ""));
    const returning = Number.isFinite(createdAt) && Date.now() - createdAt > 12 * 60 * 60 * 1000;

    return NextResponse.json(
      payload({
        userId: user.id,
        firstName,
        lastName,
        avatarUrl,
        returning,
        destination: resolved,
        companyName,
        orgLogoUrl: welcomeLogoUrl({
          email: loginEmail || profile?.email || emailValue,
          destination: resolved,
          isStaff: listedSuper,
          orgLogoUrl,
        }),
      }),
    );
  } catch (error) {
    console.error("[auth/welcome]", error);
    if (userId) {
      const dest = "/dashboard";
      return NextResponse.json(
        payload({ userId, firstName: null, destination: dest, orgLogoUrl: welcomeLogoUrl({ destination: dest }) }),
      );
    }
    return NextResponse.json({ error: "Nous n’avons pas trouvé votre espace." }, { status: 500 });
  }
}
