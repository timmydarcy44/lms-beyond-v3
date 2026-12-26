import { redirect } from "next/navigation";
import { ExpertFrame } from "@/components/expert/expert-frame";
import { expertSetPasswordPath } from "@/lib/expert/signup-redirect";
import { loadOrCreateExpertProfile } from "@/lib/expert/load-expert-profile";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import { JADE_EXPERT } from "@/lib/demo/jade-dashboard-mocks";
import { isSuperAdminEmailAllowlisted } from "@/lib/auth/super-admin-email-allowlist";
import { getSession } from "@/lib/auth/session";
import { loadExpertPoleState } from "@/lib/expert/poles";
import { getServerClient } from "@/lib/supabase/server";
import "@/styles/expert-theme.css";

export default async function ExpertDashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.id) {
    redirect("/login?next=/dashboard/expert");
  }

  if (isJadeDemoEmail(session.email)) {
    return (
      <ExpertFrame
        expert={JADE_EXPERT}
        emailConfirmed
        pole="formation"
        memberships={[{ pole: "formation", status: "active" }]}
        managerPoles={[]}
      >
        {children}
      </ExpertFrame>
    );
  }

  const superAdmin = isSuperAdminEmailAllowlisted(session.email);
  const supabase = await getServerClient();
  if (!supabase) {
    redirect(superAdmin ? "/super" : "/login?next=/dashboard/expert");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user?.user_metadata?.needs_password_setup === true) {
    redirect(expertSetPasswordPath());
  }

  const expert = await loadOrCreateExpertProfile(supabase, session.id, user);

  if (!expert) {
    redirect(superAdmin ? "/super" : "/login?next=/dashboard/expert");
  }

  const emailConfirmed = Boolean(user?.email_confirmed_at) || user?.user_metadata?.needs_password_setup === false;
  let poles: Awaited<ReturnType<typeof loadExpertPoleState>>;
  try {
    poles = await loadExpertPoleState();
  } catch {
    poles = { ready: false, pole: "formation", memberships: [], managerPoles: [] };
  }

  return (
    <ExpertFrame
      expert={expert}
      emailConfirmed={emailConfirmed}
      pole={poles.pole}
      memberships={poles.memberships}
      managerPoles={poles.managerPoles}
    >
      {children}
    </ExpertFrame>
  );
}
