import { redirect } from "next/navigation";
import { ExpertFrame } from "@/components/expert/expert-frame";
import { JADE_EXPERT } from "@/lib/demo/jade-dashboard-mocks";
import { isJadeDemoEmail } from "@/lib/demo/jade-account";
import { isByoundCarePraticienEmail } from "@/lib/care/praticien-emails";
import { canOpenPraticienDashboard } from "@/lib/care/grant-praticien-access";
import { PraticienPreviewBanner } from "@/components/control/praticien-preview-banner";
import { readPraticienPreviewContext, readPraticienPreviewReturnTo } from "@/lib/control/praticien-preview";
import { getSession } from "@/lib/auth/session";
import type { ExpertAccessRow } from "@/lib/expert/expert-access";
import { resolveCareExpertId } from "@/lib/expert/care-auth";
import { loadOrCreateExpertProfile } from "@/lib/expert/load-expert-profile";
import { hasActiveCare, loadExpertPoleState } from "@/lib/expert/poles";
import { getServerClient, getServiceRoleClient } from "@/lib/supabase/server";
import "@/styles/expert-theme.css";

const CARE_MEMBERSHIPS = [{ pole: "care" as const, status: "active" as const }];
const STUB_EXPERT: ExpertAccessRow = {
  id: "praticien",
  first_name: "Praticien",
  review_status: "approved",
  is_active: true,
};

function rethrowNext(error: unknown) {
  const digest = typeof error === "object" && error && "digest" in error ? String((error as { digest?: unknown }).digest) : "";
  if (digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_NOT_FOUND")) throw error;
}

export default async function PraticienDashboardLayout({ children }: { children: React.ReactNode }) {
  try {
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

    const supabase = await getServerClient();
    if (!supabase) {
      redirect("/login?next=/dashboard/praticien");
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    const praticienEmail = session.email ?? user?.email ?? null;
    const preview = await readPraticienPreviewContext();
    const previewing = Boolean(preview && !preview.expired && preview.staffId === session.id);
    const expertId = (await resolveCareExpertId(session.id, praticienEmail)) ?? session.id;
    const db = getServiceRoleClient() ?? supabase;
    const flagQuery = await db.from("experts").select("id,is_care_expert").eq("id", expertId).maybeSingle();
    const flagByEmail =
      !flagQuery.data && !previewing && praticienEmail
        ? await db.from("experts").select("id,is_care_expert").ilike("email", praticienEmail).maybeSingle()
        : flagQuery;
    if (
      !previewing &&
      !canOpenPraticienDashboard({
        email: praticienEmail,
        isCareExpert: Boolean((flagByEmail.data as { is_care_expert?: boolean | null } | null)?.is_care_expert),
      })
    ) {
      redirect("/unauthorized");
    }
    const expertLoader = previewing ? db : supabase;
    const expert =
      (await loadOrCreateExpertProfile(expertLoader, expertId, user)) ??
      (!previewing && expertId !== session.id ? await loadOrCreateExpertProfile(supabase, session.id, user) : null);
    if (!expert) {
      if (isByoundCarePraticienEmail(praticienEmail)) {
        return (
          <ExpertFrame
            expert={{ ...STUB_EXPERT, first_name: "Jessica", last_name: "Contentin", review_status: "approved", is_active: true }}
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
      redirect("/unauthorized");
    }

    let poles: Awaited<ReturnType<typeof loadExpertPoleState>>;
    try {
      poles = await loadExpertPoleState();
    } catch {
      poles = { ready: false, pole: "care", memberships: [], managerPoles: [] };
    }

    const memberships = hasActiveCare(poles.memberships) ? poles.memberships : CARE_MEMBERSHIPS;
    const emailConfirmed = Boolean(user?.email_confirmed_at) || user?.user_metadata?.needs_password_setup === false;
    const previewReturn = previewing ? await readPraticienPreviewReturnTo() : null;
    const frame = (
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
    if (!previewing || !preview) return frame;
    return (
      <>
        <PraticienPreviewBanner targetName={preview.expertName} returnHref={previewReturn ?? "/super/care/praticiens"} />
        {frame}
      </>
    );
  } catch (error) {
    rethrowNext(error);
    console.error("[dashboard/praticien/layout]", error);
    return (
      <ExpertFrame
        expert={STUB_EXPERT}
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
}
