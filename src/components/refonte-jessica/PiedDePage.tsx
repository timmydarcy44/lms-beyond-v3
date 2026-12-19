import Image from "next/image";
import Link from "next/link";
import { LIEN_MENTIONS_LEGALES } from "./config";

export default function PiedDePage() {
  return (
    <footer className="jc-pied-fond">
      <div className="jc-pied-bloc">
        <div className="jc-pied-bloc-2">
          <div>
            <p className="jc-pied-texte">Jessica Contentin</p>
            <a className="jc-pied-lien" href="https://www.byoundcare.fr">
              <Image
                src="https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/jessica%20contentin/badge-membre-fondateur-byound-care-blanc.png"
                alt="Membre fondateur de Byound Care"
                width={1200}
                height={471}
                sizes="212px"
                className="jc-pied-photo"
              />
            </a>
          </div>
          <address className="jc-pied-adresse">
            <strong className="jc-pied-fort">Cabinet de neuroéducation</strong>
            <br />
            134 rue Élise Deroche, quartier Koenig
            <br />
            14760 Bretteville-sur-Odon
          </address>
        </div>
        <div className="jc-pied-bloc-3">
          <p className="jc-pied-texte-2">
            <span>© 2026 Jessica Contentin</span>
            {LIEN_MENTIONS_LEGALES && (
              <Link href={LIEN_MENTIONS_LEGALES} className="jc-pied-legal">Mentions légales</Link>
            )}
            <Link href="/confidentialite" className="jc-pied-legal">Confidentialité</Link>
            <Link href="/cookies" className="jc-pied-legal">Cookies</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
