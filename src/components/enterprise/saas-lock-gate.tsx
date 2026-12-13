"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useOptionalEnterpriseOverviewContext } from "@/components/enterprise/enterprise-overview-provider";
import {
  isSaasLockedAllowedPath,
  orgHasSaasAccess,
  SAAS_LOCK_HOME,
} from "@/lib/entreprise/saas-access";

export function SaasLockGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const overview = useOptionalEnterpriseOverviewContext();
  const org = overview?.data?.organisation;
  const ready = Boolean(overview?.data);

  const unlocked =
    !ready ||
    orgHasSaasAccess({
      saas_access: org?.saas_access,
      edge_offer: org?.edge_offer,
      created_at: org?.created_at,
      super_admin_preview: overview?.data?.super_admin_preview,
    });

  useEffect(() => {
    if (!ready || unlocked) return;
    if (pathname === "/dashboard/entreprise") {
      router.replace(SAAS_LOCK_HOME);
    }
  }, [pathname, ready, router, unlocked]);

  if (isSaasLockedAllowedPath(pathname)) {
    return <>{children}</>;
  }

  if (!ready) {
    return <div className="min-h-[40vh] bg-[#F4F4F1]" aria-busy="true" />;
  }

  if (unlocked) return <>{children}</>;

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-[#0F2A6B] px-4 py-16">
      <div className="max-w-md rounded-[28px] bg-white p-8 text-[#0B1220]">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#5B6478]">Abonnement requis</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.03em]">Votre espace est prêt. Souscrivez pour l’ouvrir.</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#4A5468]">
          Le dashboard RH, le LMS et le recrutement sont inclus dans un abonnement Byound. Configurez votre offre, puis un conseiller finalise l’accès.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/tarifs#configurateur"
            className="inline-flex h-11 items-center justify-center rounded-full bg-[#1E40AF] px-5 text-sm font-semibold text-white"
          >
            Voir les tarifs
          </Link>
          <Link
            href="/dashboard/entreprise/abonnement"
            className="inline-flex h-11 items-center justify-center rounded-full border border-[#E3E8F2] px-5 text-sm font-semibold"
          >
            Mon abonnement
          </Link>
        </div>
      </div>
    </div>
  );
}
