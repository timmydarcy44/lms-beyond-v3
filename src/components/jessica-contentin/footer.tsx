import Link from "next/link";
import {
  JESSICA_CONTENTIN_PHONE_DISPLAY,
  JESSICA_CONTENTIN_PHONE_TEL,
} from "@/lib/jessica-contentin/studio-config";

const BOOKING_URL = "https://perfactive.fr/psychopedagogue/rocquancourt/jessica-contentin";

export function JessicaContentinFooter() {
  return (
    <footer className="bg-[#E6D9C6]/30 border-t border-[#E6D9C6]">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid md:grid-cols-4 gap-8">
          {/* Logo & Description */}
          <div className="md:col-span-2">
            <h3
              className="text-xl font-semibold text-[#2F2A25] mb-4"
              style={{
                fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif',
              }}
            >
              Jessica Contentin
            </h3>
            <p
              className="text-[#2F2A25]/80"
              style={{
                fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif',
              }}
            >
              Professeure en santé
            </p>
            <p
              className="text-[#2F2A25]/80 mb-4"
              style={{
                fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif',
              }}
            >
              Psychopédagogue certifiée en neuroéducation
            </p>
            <p
              className="text-sm text-[#2F2A25]/70"
              style={{
                fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif',
              }}
            >
              134 rue Elise Deroche - 14760 Bretteville sur Odon (Quartier Koenig)
            </p>
            <p
              className="text-sm text-[#2F2A25]/70 mt-2"
              style={{
                fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif',
              }}
            >
              📞{" "}
              <a href={JESSICA_CONTENTIN_PHONE_TEL} className="hover:text-[#C6A664]">
                {JESSICA_CONTENTIN_PHONE_DISPLAY}
              </a>
            </p>
          </div>

          {/* Navigation - Pages principales */}
          <div>
            <h4
              className="text-sm font-semibold text-[#2F2A25] mb-4 uppercase tracking-wider"
              style={{
                fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif',
              }}
            >
              Pages
            </h4>
            <ul className="space-y-2">
              <li>
                <Link href="/jessica-contentin" className="text-sm text-[#2F2A25]/80 hover:text-[#C6A664] transition-colors">
                  Accueil
                </Link>
              </li>
              <li>
                <Link href="/jessica-contentin/consultations" className="text-sm text-[#2F2A25]/80 hover:text-[#C6A664] transition-colors">
                  Consultations
                </Link>
              </li>
              <li>
                <Link href="/jessica-contentin/specialites" className="text-sm text-[#2F2A25]/80 hover:text-[#C6A664] transition-colors">
                  Spécialités
                </Link>
              </li>
              <li>
                <Link href="/jessica-contentin/orientation" className="text-sm text-[#2F2A25]/80 hover:text-[#C6A664] transition-colors">
                  Orientation
                </Link>
              </li>
              <li>
                <Link href="/jessica-contentin/ressources" className="text-sm text-[#2F2A25]/80 hover:text-[#C6A664] transition-colors">
                  Outils et ressources
                </Link>
              </li>
              <li>
                <Link href="/jessica-contentin/blog" className="text-sm text-[#2F2A25]/80 hover:text-[#C6A664] transition-colors">
                  Blog
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4
              className="text-sm font-semibold text-[#2F2A25] mb-4 uppercase tracking-wider"
              style={{
                fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif',
              }}
            >
              Contact
            </h4>
            <ul className="space-y-2">
              <li>
                <a
                  href={BOOKING_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-[#C6A664] hover:text-[#B88A44]"
                >
                  Prendre rendez-vous
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-[#E6D9C6]">
          <p
            className="text-center text-sm text-[#2F2A25]/70"
            style={{
              fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif',
            }}
          >
            © {new Date().getFullYear()} Jessica CONTENTIN. Tous droits réservés.
            {" · "}
            <Link href="/cookies" className="underline">
              Cookies
            </Link>
            {" · "}
            <Link href="/confidentialite" className="underline">
              Confidentialité
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}

