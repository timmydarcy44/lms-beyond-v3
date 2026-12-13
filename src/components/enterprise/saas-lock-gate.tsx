"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useOptionalEnterpriseOverviewContext } from "@/components/enterprise/enterprise-overview-provider";
import {
  isSaasLockedAllowedPath,
  resolveSaasModules,
  SAAS_SUBSCRIBE_HREF,
} from "@/lib/entreprise/saas-access";

export function SaasLockGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const overview = useOptionalEnterpriseOverviewContext();
  const org = overview?.data?.organisation;
  const ready = Boolean(overview?.data);

  const modules = resolveSaasModules({
    saas_access: org?.saas_access,
    edge_offer: org?.edge_offer,
    created_at: org?.created_at,
    super_admin_preview: overview?.data?.super_admin_preview,
    features: org?.saas_features,
  });
  const allowed = !ready || isSaasLockedAllowedPath(pathname, modules);
  const shouldRedirect = ready && !allowed;

  useEffect(() => {
    if (shouldRedirect) router.replace(SAAS_SUBSCRIBE_HREF);
  }, [router, shouldRedirect]);

  if (allowed) return <>{children}</>;
  return <div className="min-h-[40vh] bg-[#F4F4F1]" aria-busy="true" />;
}
