"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useOptionalEnterpriseOverviewContext } from "@/components/enterprise/enterprise-overview-provider";
import {
  isSaasLockedAllowedPath,
  isSaasTrialWindowOpen,
  resolveSaasModules,
  saasAccessFromOrganisation,
  SAAS_SUBSCRIBE_HREF,
} from "@/lib/entreprise/saas-access";

export function SaasLockGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const overview = useOptionalEnterpriseOverviewContext();
  const org = overview?.data?.organisation;
  const ready = Boolean(overview?.data);

  const access = saasAccessFromOrganisation(org, { super_admin_preview: overview?.data?.super_admin_preview });
  const modules = resolveSaasModules(access);
  const allowed = !ready || isSaasLockedAllowedPath(pathname, modules, isSaasTrialWindowOpen(access));
  const shouldRedirect = ready && !allowed;

  useEffect(() => {
    if (shouldRedirect) router.replace(SAAS_SUBSCRIBE_HREF);
  }, [router, shouldRedirect]);

  if (allowed) return <>{children}</>;
  return <div className="min-h-[40vh] bg-transparent" aria-busy="true" />;
}
