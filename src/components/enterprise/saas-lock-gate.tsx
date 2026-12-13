"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useOptionalEnterpriseOverviewContext } from "@/components/enterprise/enterprise-overview-provider";
import { isSaasLockedAllowedPath, orgHasSaasAccess } from "@/lib/entreprise/saas-access";

function pitchForPath(pathname: string): { title: string; body: string } {
  if (
    pathname.startsWith("/dashboard/entreprise/offres") ||
    pathname.startsWith("/dashboard/entreprise/talents") ||
    pathname.startsWith("/dashboard/entreprise/matchs") ||
    pathname.startsWith("/dashboard/entreprise/talent-radar") ||
    pathname.startsWith("/dashboard/entreprise/radar")
  ) {
    return {
      title: "Recrutement par les compétences",
      body: "ATS, matching (soft skills, IDMC, comportemental) et vivier de talents. Recrutez au-delà du CV, dès 149 € HT / mois.",
    };
  }
  if (
    pathname.startsWith("/dashboard/entreprise/formations/creer") ||
    pathname.startsWith("/dashboard/entreprise/formations/gerer") ||
    pathname.startsWith("/dashboard/entreprise/formations/parcours") ||
    pathname.startsWith("/dashboard/entreprise/formations/catalogue")
  ) {
    return {
      title: "Byound Learning",
      body: "LMS, Byound AI (reformulation, schémas, audio), parcours et analytics. 8 € HT / apprenant / mois, avec remises volume.",
    };
  }
  return {
    title: "Byound RH",
    body: "Cartographie des compétences, évaluations collaborateurs, analytics et Open Badges. À partir de 69 € HT / mois selon l’effectif.",
  };
}

export function SaasLockGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "";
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

  if (isSaasLockedAllowedPath(pathname)) {
    return <>{children}</>;
  }

  if (!ready) {
    return <div className="min-h-[40vh] bg-[#F4F4F1]" aria-busy="true" />;
  }

  if (unlocked) return <>{children}</>;

  const pitch = pitchForPath(pathname);

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-[#0F2A6B] px-4 py-16">
      <div className="max-w-md rounded-[28px] bg-white p-8 text-[#0B1220]">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#5B6478]">Inclus dans l’abonnement</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.03em]">{pitch.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#4A5468]">{pitch.body}</p>
        <p className="mt-3 text-sm text-[#4A5468]">
          Le canal Avec Byound reste ouvert : catalogue, demandes et suivi de formation.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/tarifs#configurateur"
            className="inline-flex h-11 items-center justify-center rounded-full bg-[#1E40AF] px-5 text-sm font-semibold text-white"
          >
            Voir les tarifs
          </Link>
          <Link
            href="/dashboard/entreprise/formations/demander"
            className="inline-flex h-11 items-center justify-center rounded-full border border-[#E3E8F2] px-5 text-sm font-semibold"
          >
            Catalogue Byound
          </Link>
        </div>
      </div>
    </div>
  );
}
