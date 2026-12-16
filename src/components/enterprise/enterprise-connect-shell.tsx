"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { EnterpriseMobileNav } from "@/components/EnterpriseSidebar";
import { EnterpriseOverviewProvider } from "@/components/enterprise/enterprise-overview-provider";
import { FormationOnlyGate } from "@/components/enterprise/formation-only-gate";
import { EntrepriseTrialBanner } from "@/components/enterprise/entreprise-trial-banner";
import { SaasLockGate } from "@/components/enterprise/saas-lock-gate";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function EnterpriseConnectShell({ children }: { children: ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session?.user) {
        router.replace("/login?from=entreprise");
      }
    })();
  }, [router]);

  return (
    <EnterpriseOverviewProvider>
      <FormationOnlyGate>
        <div className="min-w-0 max-w-full overflow-x-hidden">
          <EnterpriseMobileNav />
          <div
            data-page-enter-content
            className="min-[900px]:pl-[var(--app-sidebar-offset,280px)] min-[900px]:transition-[padding] min-[900px]:duration-200"
          >
            <EntrepriseTrialBanner />
            <SaasLockGate>{children}</SaasLockGate>
          </div>
        </div>
      </FormationOnlyGate>
    </EnterpriseOverviewProvider>
  );
}
