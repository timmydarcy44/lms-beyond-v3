"use client";

import Link from "next/link";
import { useExpertAccess } from "@/components/expert/expert-access-provider";
import { expertSetPasswordPath } from "@/lib/expert/signup-redirect";
import { expertReviewStatusLabel } from "@/lib/expert/expert-access";
import { praticienPaths } from "@/lib/care/dashboard-paths";

export default function PraticienParametresPage() {
  const { expert } = useExpertAccess();

  return (
    <div className="min-h-screen bg-[#070b1f] text-white">
      <main className="min-h-screen">
        <div className="mx-auto max-w-4xl px-6 py-10 pb-24">
          <header className="mb-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--care-accent,#E9B8C2)]">Paramètres</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Mon compte</h1>
          </header>

          <section className="space-y-4">
            <div className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/40">Compte</p>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-white/50">Email</dt>
                  <dd className="font-medium">{expert.email ?? "—"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-white/50">Statut profil</dt>
                  <dd className="font-medium">{expertReviewStatusLabel(expert.review_status)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-white/50">Profil actif</dt>
                  <dd className="font-medium">{expert.is_active ? "Oui" : "Non"}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm">
              <p className="text-sm font-medium">Sécurité</p>
              <p className="mt-2 text-sm text-white/55">Modifiez votre mot de passe à tout moment.</p>
              <Link
                href={expertSetPasswordPath()}
                className="mt-4 inline-flex rounded-2xl border border-[var(--care-accent,#E9B8C2)]/20 bg-[var(--care-accent,#E9B8C2)]/10 px-4 py-2.5 text-sm font-medium text-[var(--care-accent,#E9B8C2)] hover:bg-[var(--care-accent,#E9B8C2)]/16"
              >
                Modifier mon mot de passe
              </Link>
            </div>

            <div className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm">
              <p className="text-sm font-medium">Qualité et signalement</p>
              <p className="mt-2 text-sm text-white/55">
                Déposez une réclamation sur l’espace praticien, ou un signalement sensible.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href={praticienPaths.reclamation}
                  className="inline-flex rounded-2xl border border-[var(--care-accent,#E9B8C2)]/20 bg-[var(--care-accent,#E9B8C2)]/10 px-4 py-2.5 text-sm font-medium text-[var(--care-accent,#E9B8C2)] hover:bg-[var(--care-accent,#E9B8C2)]/16"
                >
                  Réclamation
                </Link>
                <Link
                  href={praticienPaths.signalement}
                  className="inline-flex rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white/80 hover:bg-white/[0.07]"
                >
                  Signalement
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
