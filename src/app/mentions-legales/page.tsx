import type { Metadata } from "next";
import { LegalDoc, LegalH2 } from "@/components/legal/legal-doc";
import { BYOUND_COMPANY, companyPostalAddress, ndaActivityDeclaration } from "@/lib/company";

export const metadata: Metadata = {
  title: "Mentions légales — Byound",
  description: "Éditeur, hébergeur et mentions légales des sites Byound.",
  robots: { index: true, follow: true },
};

export default function MentionsLegalesPage() {
  return (
    <LegalDoc
      kicker="Informations légales"
      title="Mentions légales"
      intro="Éditeur du site, hébergement et contact."
    >
      <div>
        <LegalH2>Éditeur</LegalH2>
        <p className="mt-1">
          {BYOUND_COMPANY.legal_name} ({BYOUND_COMPANY.legal_form})
          <br />
          SIRET {BYOUND_COMPANY.siret} · SIREN {BYOUND_COMPANY.siren}
          <br />
          TVA {BYOUND_COMPANY.vat_intra}
          <br />
          {companyPostalAddress()}
          <br />
          {ndaActivityDeclaration(BYOUND_COMPANY.nda)}
        </p>
      </div>
      <div>
        <LegalH2>Contact</LegalH2>
        <p className="mt-1">
          <a className="underline hover:text-white" href={`mailto:${BYOUND_COMPANY.email}`}>
            {BYOUND_COMPANY.email}
          </a>
        </p>
      </div>
      <div>
        <LegalH2>Hébergement</LegalH2>
        <p className="mt-1">
          Sites servis par Vercel Inc. Le traitement applicatif des données de formation est assuré
          via l’infrastructure Supabase utilisée par {BYOUND_COMPANY.legal_name}.
        </p>
      </div>
      <div>
        <LegalH2>Propriété intellectuelle</LegalH2>
        <p className="mt-1">
          Les contenus, marques et visuels Byound sont protégés. Toute reproduction non autorisée
          est interdite.
        </p>
      </div>
    </LegalDoc>
  );
}
