"use client";

import { Suspense } from "react";
import { EdgePageAmbiance } from "@/components/apprenant/edge-page-ambiance";
import { OffersList } from "@/components/apprenant/offres/offers-list";
import { APPRENANT_PAGE_SHELL } from "@/lib/apprenant/connect-nav";

export default function ApprenantOffresPage() {
  return (
    <EdgePageAmbiance ambiance="skills">
      <Suspense
        fallback={
          <div className={`${APPRENANT_PAGE_SHELL} text-[14px] text-white/40`}>Chargement des offres…</div>
        }
      >
        <OffersList />
      </Suspense>
    </EdgePageAmbiance>
  );
}
