import Link from "next/link";
import { SALARIE_PAGE_KICKER, SALARIE_PAGE_LEAD, SALARIE_PAGE_SHELL, SALARIE_PAGE_TITLE } from "@/lib/salarie/connect-nav";

export const dynamic = "force-dynamic";

export default function PulseConfidentialitePage() {
  return (
    <div className={SALARIE_PAGE_SHELL}>
      <p className={SALARIE_PAGE_KICKER}>Pulse</p>
      <h1 className={SALARIE_PAGE_TITLE}>Comment Pulse protège vos réponses</h1>
      <p className={SALARIE_PAGE_LEAD}>
        Vos réponses individuelles ne sont jamais visibles par votre entreprise, ni par un administrateur Byound dans l’interface.
      </p>
      <div className="mt-8 max-w-3xl space-y-6 text-sm leading-6 text-white/70">
        <section>
          <h2 className="text-lg font-extrabold text-white">Finalité</h2>
          <p className="mt-2">
            Pulse vous donne un suivi personnel de votre climat de travail, et donne à votre organisation une moyenne d’équipe pour agir collectivement. Répondre est facultatif.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-extrabold text-white">Données collectées</h2>
          <p className="mt-2">
            Cinq notes de 1 à 5 (humeur, énergie, charge, soutien, reconnaissance), parfois une question tournante, et une note libre optionnelle. La note libre n’est jamais transmise à l’entreprise.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-extrabold text-white">Anonymisation</h2>
          <p className="mt-2">
            Votre identité est stockée séparément de vos notes. Les moyennes d’équipe n’apparaissent que s’il y a au moins 5 réponses. Aucun texte libre, aucun nom, aucune note individuelle n’est accessible aux rôles entreprise.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-extrabold text-white">Conservation</h2>
          <p className="mt-2">
            Les réponses anonymes (pulse_responses) sont conservées 24 mois puis supprimées. Votre historique personnel chiffré reste jusqu’à ce que vous le supprimiez, ou jusqu’à la fin de votre compte.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-extrabold text-white">Vos droits</h2>
          <p className="mt-2">
            Vous pouvez supprimer votre historique depuis Pulse, désactiver les rappels, et écrire à contact@byound.fr pour toute question. Un échange demandé à votre manager est volontaire et nominatif : ce n’est plus anonyme.
          </p>
        </section>
        <Link href="/dashboard/salarie/pulse" className="inline-flex font-semibold text-[#C9C2FF]">
          Retour à Pulse →
        </Link>
      </div>
    </div>
  );
}
