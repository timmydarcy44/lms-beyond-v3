import { redirect } from "next/navigation";
import { ExpertFrame } from "@/components/expert/expert-frame";
import { JADE_EXPERT } from "@/lib/demo/jade-dashboard-mocks";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import { isSuperAdminEmailAllowlisted } from "@/lib/auth/super-admin-email-allowlist";
import { getSession } from "@/lib/auth/session";
import { loadOrCreateExpertProfile } from "@/lib/expert/load-expert-profile";
import { hasActiveCare, loadExpertPoleState } from "@/lib/expert/poles";
import { getServerClient } from "@/lib/supabase/server";
import "@/styles/expert-theme.css";

const CARE_MEMBERSHIPS = [{ pole: "care" as const, status: "active" as const }];

export default async function PraticienDashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.id) {
    redirect("/login?next=/dashboard/praticien");
  }

  if (isJadeDemoEmail(session.email)) {
    return (
      <ExpertFrame
        expert={JADE_EXPERT}
        emailConfirmed
        pole="care"
        memberships={CARE_MEMBERSHIPS}
        managerPoles={[]}
        variant="praticien"
      >
        {children}
      </ExpertFrame>
    );
  }

  const superAdmin = isSuperAdminEmailAllowlisted(session.email);
  const supabase = await getServerClient();
  if (!supabase) {
    redirect(superAdmin ? "/super" : "/login?next=/dashboard/praticien");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const expert = await loadOrCreateExpertProfile(supabase, session.id, user);
  if (!expert) {
    redirect(superAdmin ? "/super" : "/unauthorized");
  }

  let poles: Awaited<ReturnType<typeof loadExpertPoleState>>;
  try {
    poles = await loadExpertPoleState();
  } catch {
    poles = { ready: false, pole: "care", memberships: [], managerPoles: [] };
  }

  const memberships = hasActiveCare(poles.memberships) ? poles.memberships : CARE_MEMBERSHIPS;
  const emailConfirmed = Boolean(user?.email_confirmed_at) || user?.user_metadata?.needs_password_setup === false;

  return (
    <ExpertFrame
      expert={expert}
      emailConfirmed={emailConfirmed}
      pole="care"
      memberships={memberships}
      managerPoles={poles.managerPoles}
      variant="praticien"
    >
      {children}
    </ExpertFrame>
  );
}
