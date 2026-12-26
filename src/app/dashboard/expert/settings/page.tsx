"use client";

import Link from "next/link";
import { useExpertAccess } from "@/components/expert/expert-access-provider";
import { expertSetPasswordPath } from "@/lib/expert/signup-redirect";
import { expertReviewStatusLabel } from "@/lib/expert/expert-access";

export default function ExpertSettingsPage() {
  const { expert } = useExpertAccess();

  return (
    <div className="min-h-screen bg-[#070b1f] text-white">
      <main className="min-h-screen">
        <div className="mx-auto max-w-4xl px-6 py-10 pb-24">
          <header className="mb-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#A9AEFF]">Paramètres</p>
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
                className="mt-4 inline-flex rounded-2xl border border-[#635BFF]/20 bg-[#635BFF]/8 px-4 py-2.5 text-sm font-medium text-[#A9AEFF] hover:bg-[#635BFF]/12"
              >
                Modifier mon mot de passe
              </Link>
            </div>

            <div className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm">
              <p className="text-sm font-medium">Qualité et signalement</p>
              <p className="mt-2 text-sm text-white/55">
                Déposez une réclamation sur l’espace expert, ou un signalement sensible.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href="/dashboard/expert/reclamation"
                  className="inline-flex rounded-2xl border border-[#635BFF]/20 bg-[#635BFF]/8 px-4 py-2.5 text-sm font-medium text-[#A9AEFF] hover:bg-[#635BFF]/12"
                >
                  Réclamation
                </Link>
                <Link
                  href="/dashboard/expert/signalement"
                  className="inline-flex rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white/80 hover:bg-white/[0.07]"
                >
                  Signalement
                </Link>
              </div>
            </div>

            <div className="rounded-[28px] border border-white/[0.07] bg-[#10173a]/70 p-6 shadow-sm">
              <p className="text-sm font-medium">Support Byound</p>
              <a
                href="mailto:noreply@byound.fr"
                className="mt-2 inline-block text-sm text-[#A9AEFF] hover:underline"
              >
                noreply@byound.fr
              </a>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
