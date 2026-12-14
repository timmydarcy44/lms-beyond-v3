import type { Metadata } from "next";
import { ManageCookiesLink } from "@/components/legal/manage-cookies-link";
import { LegalDoc, LegalH2 } from "@/components/legal/legal-doc";
import { BYOUND_COMPANY } from "@/lib/company";

export const metadata: Metadata = {
  title: "Politique cookies — Byound",
  description: "Cookies utilisés sur les sites Byound, durées et moyens de gérer votre consentement.",
  robots: { index: true, follow: true },
};

export default function CookiesPage() {
  return (
    <LegalDoc
      kicker="RGPD · ePrivacy"
      title="Politique cookies"
      intro="Cette page décrit les cookies déposés sur byound.fr et edgebs.fr, et comment les accepter ou les refuser."
    >
      <div>
        <LegalH2>1. Qu’est-ce qu’un cookie ?</LegalH2>
        <p className="mt-1">
          Un cookie est un petit fichier enregistré sur votre terminal. Il permet de faire
          fonctionner le site, de mémoriser un choix, ou — seulement si vous l’acceptez — de mesurer
          l’audience ou l’origine d’une visite.
        </p>
      </div>
      <div>
        <LegalH2>2. Cookies nécessaires</LegalH2>
        <p className="mt-1">
          Ils sont indispensables (connexion, sécurité, mémorisation de votre choix cookies). Ils ne
          requièrent pas de consentement. Durée : session ou jusqu’à 13 mois pour le choix cookies (
          <code className="text-[#C5CBE0]">byound_cookie_consent</code>
          ).
        </p>
      </div>
      <div>
        <LegalH2>3. Mesure d’audience</LegalH2>
        <p className="mt-1">
          Si vous acceptez, Google Tag Manager ({BYOUND_COMPANY.legal_name} — conteneur GTM) peut
          déposer des cookies de mesure (souvent préfixés <code className="text-[#C5CBE0]">_ga</code>
          ). Durée : jusqu’à 13 mois. Refus : le script n’est pas chargé.
        </p>
      </div>
      <div>
        <LegalH2>4. Campagnes</LegalH2>
        <p className="mt-1">
          Si vous acceptez, un cookie <code className="text-[#C5CBE0]">byound_school_utm</code> peut
          mémoriser la source de votre visite (paramètres UTM) pendant 90 jours, pour relier une
          inscription à une campagne. Refus : ce cookie n’est pas déposé.
        </p>
      </div>
      <div>
        <LegalH2>5. Vos choix</LegalH2>
        <p className="mt-1">
          Au premier affichage, un bandeau vous permet d’accepter, de refuser ou de personnaliser.
          Vous pouvez modifier ce choix à tout moment : <ManageCookiesLink />. Le refus n’empêche pas
          la navigation.
        </p>
      </div>
      <div>
        <LegalH2>6. Contact</LegalH2>
        <p className="mt-1">
          Pour une question sur les cookies :{" "}
          <a className="underline hover:text-white" href={`mailto:${BYOUND_COMPANY.email}`}>
            {BYOUND_COMPANY.email}
          </a>
          .
        </p>
      </div>
    </LegalDoc>
  );
}
