import Link from "next/link";
import EnterpriseSidebar from "@/components/EnterpriseSidebar";
import { AvecByoundTabs } from "@/components/entreprise/avec-byound-tabs";
import { CLIENT_SUIVI_STEPS } from "@/lib/entreprise/client-formation-suivi";
import { listOrgFormationSuivi } from "@/lib/entreprise/list-org-formation-suivi";
import { requireEntrepriseOrgId } from "@/lib/org/require-dashboard-org";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

function formatWhen(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

export default async function EntrepriseFormationsSuiviPage() {
  const { orgId } = await requireEntrepriseOrgId("/dashboard/entreprise/formations/suivi");
  const { items, error } = await listOrgFormationSuivi(orgId);

  return (
    <div className="flex min-h-screen bg-transparent text-white">
      <EnterpriseSidebar />
      <main className="min-h-screen flex-1 px-4 py-8 sm:px-6 lg:px-10">
        <header className="mx-auto mb-2 max-w-6xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45">Avec Byound</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Suivi des formations</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-white/60">
            Toutes vos demandes — catalogue et formations rédigées pour Byound — avec l’étape en cours :
            demande, devis, convention, réalisée.
          </p>
        </header>
        <div className="mx-auto max-w-6xl">
          <AvecByoundTabs />
          {error ? <p className="mb-4 text-sm text-rose-300">{error}</p> : null}
          {items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-6 py-12 text-center">
              <p className="text-base font-semibold">Aucune demande pour le moment</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-white/50">
                Demandez une formation du catalogue, ou créez un cadrage et envoyez-le à Byound. Le suivi
                s’affiche ici.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href="/dashboard/entreprise/formations/demander"
                  className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-black"
                >
                  Catalogue
                </Link>
                <Link
                  href="/dashboard/entreprise/formations/demander-surmesure"
                  className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white"
                >
                  Créer et demander
                </Link>
              </div>
            </div>
          ) : (
            <ul className="grid gap-4">
              {items.map((item) => {
                const currentIndex = CLIENT_SUIVI_STEPS.findIndex((step) => step.id === item.step);
                return (
                  <li
                    key={item.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet-300">
                          {item.kindLabel}
                          {item.createdAt ? ` · ${formatWhen(item.createdAt)}` : ""}
                        </p>
                        <h2 className="mt-2 text-xl font-extrabold tracking-tight">
                          <Link href={item.href} className="hover:text-violet-200">
                            {item.title}
                          </Link>
                        </h2>
                        <p className="mt-2 text-sm text-white/60">{item.note}</p>
                        <Link
                          href={item.href}
                          className="mt-3 inline-flex text-sm font-semibold text-violet-300 hover:text-white"
                        >
                          Voir la fiche et le PDF →
                        </Link>
                      </div>
                      {(item.step === "devis" || item.step === "convention" || item.step === "realisee") && (
                        <Link
                          href="/dashboard/entreprise/formations/documents"
                          className="text-sm font-semibold text-violet-300 hover:text-white"
                        >
                          Devis et factures →
                        </Link>
                      )}
                    </div>
                    <ol className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {CLIENT_SUIVI_STEPS.map((step, index) => {
                        const done = index <= currentIndex;
                        const current = index === currentIndex;
                        return (
                          <li
                            key={step.id}
                            className={cn(
                              "rounded-xl border px-3 py-2 text-center text-xs font-semibold",
                              current
                                ? "border-violet-400 bg-violet-500/20 text-white"
                                : done
                                  ? "border-white/15 bg-white/10 text-white/80"
                                  : "border-white/5 bg-transparent text-white/35",
                            )}
                          >
                            {step.label}
                          </li>
                        );
                      })}
                    </ol>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}
