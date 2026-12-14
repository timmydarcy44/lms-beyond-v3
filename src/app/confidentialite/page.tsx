import type { Metadata } from "next";
import { LegalDoc, LegalH2 } from "@/components/legal/legal-doc";
import { BYOUND_COMPANY, companyPostalAddress } from "@/lib/company";

export const metadata: Metadata = {
  title: "Politique de confidentialité — Byound",
  description: "Traitement des données personnelles par SAS Byound Business (RGPD).",
  robots: { index: true, follow: true },
};

export default function ConfidentialitePage() {
  return (
    <LegalDoc
      kicker="RGPD"
      title="Politique de confidentialité"
      intro={`${BYOUND_COMPANY.legal_name} explique ici quelles données sont traitées sur ses sites et espaces, pour quelles finalités, et quels sont vos droits.`}
    >
      <div>
        <LegalH2>1. Responsable de traitement</LegalH2>
        <p className="mt-1">
          {BYOUND_COMPANY.legal_name}, {BYOUND_COMPANY.legal_form}, SIRET {BYOUND_COMPANY.siret},{" "}
          {companyPostalAddress()}. Contact :{" "}
          <a className="underline hover:text-white" href={`mailto:${BYOUND_COMPANY.email}`}>
            {BYOUND_COMPANY.email}
          </a>
          .
        </p>
      </div>
      <div>
        <LegalH2>2. Données concernées</LegalH2>
        <p className="mt-1">
          Selon l’usage du site : identité et coordonnées (compte, candidature, devis), données de
          formation et de suivi pédagogique, données de facturation, échanges de support, et données
          de connexion techniques. Les cookies non essentiels ne sont déposés qu’après consentement
          (voir la page Cookies).
        </p>
      </div>
      <div>
        <LegalH2>3. Finalités et bases légales</LegalH2>
        <ul className="mt-1 list-disc space-y-1 pl-4">
          <li>Exécution d’un contrat ou de mesures précontractuelles (formation, compte, devis).</li>
          <li>Obligations légales (comptabilité, Qualiopi, suivi des formations).</li>
          <li>Intérêt légitime (sécurité du service, amélioration du produit).</li>
          <li>Consentement (cookies d’audience et de campagne, certains envois marketing).</li>
        </ul>
      </div>
      <div>
        <LegalH2>4. Destinataires</LegalH2>
        <p className="mt-1">
          Équipes habilitées de {BYOUND_COMPANY.legal_name}, prestataires techniques (hébergement
          Vercel, base et authentification Supabase, e-mail transactionnel), organismes financeurs
          ou certificateurs lorsque la formation l’exige, et autorités si la loi l’impose. Aucune
          vente de fichiers.
        </p>
      </div>
      <div>
        <LegalH2>5. Durées</LegalH2>
        <p className="mt-1">
          Les durées suivent les besoins opérationnels et les obligations légales (comptabilité,
          preuves de formation). Les cookies d’audience, s’ils sont acceptés, sont limités à 13 mois.
          Le choix cookies est conservé 13 mois.
        </p>
      </div>
      <div>
        <LegalH2>6. Transferts hors UE</LegalH2>
        <p className="mt-1">
          Certains prestataires peuvent traiter des données hors Union européenne. Dans ce cas, des
          garanties adaptées (clauses types, mesures complémentaires) sont exigées.
        </p>
      </div>
      <div>
        <LegalH2>7. Vos droits</LegalH2>
        <p className="mt-1">
          Vous pouvez demander l’accès, la rectification, l’effacement, la limitation, la
          portabilité, et vous opposer à un traitement fondé sur l’intérêt légitime, dans les
          conditions du RGPD. Écrivez à{" "}
          <a className="underline hover:text-white" href={`mailto:${BYOUND_COMPANY.email}`}>
            {BYOUND_COMPANY.email}
          </a>
          . Vous pouvez aussi introduire une réclamation auprès de la CNIL (cnil.fr).
        </p>
      </div>
    </LegalDoc>
  );
}
