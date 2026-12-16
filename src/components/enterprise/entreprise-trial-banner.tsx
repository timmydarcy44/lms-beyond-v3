"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useOptionalEnterpriseOverviewContext } from "@/components/enterprise/enterprise-overview-provider";
import {
  isSaasTrialActive,
  saasAccessFromOrganisation,
  saasTrialCountdown,
  saasTrialEndsAtMs,
  SAAS_SUBSCRIBE_HREF,
  SAAS_TRIAL_COLLABORATOR_LIMIT,
} from "@/lib/entreprise/saas-access";

export function EntrepriseTrialBanner() {
  const overview = useOptionalEnterpriseOverviewContext();
  const org = overview?.data?.organisation;
  const access = saasAccessFromOrganisation(org, { super_admin_preview: overview?.data?.super_admin_preview });
  const endsAt = saasTrialEndsAtMs(access);
  const show = Boolean(overview?.data) && isSaasTrialActive(access) && endsAt != null;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!show || endsAt == null) return;
    const tick = () => setNow(Date.now());
    tick();
    const remaining = endsAt - Date.now();
    const every = remaining < 2 * 60 * 60 * 1000 ? 1_000 : 30_000;
    const id = window.setInterval(tick, every);
    return () => window.clearInterval(id);
  }, [show, endsAt]);

  if (!show || endsAt == null) return null;
  const countdown = saasTrialCountdown(endsAt, now);
  if (!countdown) return null;

  return (
    <div
      className={`sticky top-0 z-20 border-b px-4 py-3 sm:px-6 ${
        countdown.urgent
          ? "border-[#E8D2C4] bg-[#2A1A12] text-[#F6EDE6]"
          : "border-[#2A2458] bg-[#12102A] text-white"
      }`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[15px] font-semibold tracking-[-0.02em]">
          {countdown.headline}
          <span className={`mt-0.5 block text-[13px] font-normal sm:mt-0 sm:ml-2 sm:inline ${countdown.urgent ? "text-[#E8C4B0]" : "text-white/65"}`}>
            Jusqu’à {SAAS_TRIAL_COLLABORATOR_LIMIT} collaborateurs. Ensuite, l’abonnement est requis.
          </span>
        </p>
        <Link
          href={SAAS_SUBSCRIBE_HREF}
          className={`inline-flex h-10 shrink-0 items-center justify-center rounded-full px-4 text-[13px] font-semibold ${
            countdown.urgent ? "bg-[#F4E6DC] text-[#2A1A12]" : "bg-white text-[#12102A]"
          }`}
        >
          Voir les offres
        </Link>
      </div>
    </div>
  );
}
