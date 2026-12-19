"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { RDV } from "./config";

export default function Entete() {
  const [ouvert, setOuvert] = useState(false);
  const fermer = () => setOuvert(false);

  useEffect(() => {
    if (!ouvert) return;
    const surTouche = (e: KeyboardEvent) => e.key === "Escape" && setOuvert(false);
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [ouvert]);

  return (
    <header className="jc-entete-barre">
      <div className="jc-entete-bloc">
        <Link className="jc-entete-lien" href="/">Jessica Contentin</Link>
        <nav className="m-nav jc-entete-nav" aria-label="Navigation principale">
          <Link className="n-l jc-entete-lien-2" href="/jessica-contentin/consultations">Tarifs</Link>
          <Link className="n-l jc-entete-lien-2" href="/jessica-contentin/methode">Méthode</Link>
          <Link className="n-l jc-entete-lien-2" href="/jessica-contentin/cabinet">Cabinet</Link>
        </nav>
        <div className="jc-entete-bloc-2">
          <a className="b-d m-hc jc-entete-lien-3" href={RDV}>Prendre rendez-vous</a>
          <button
            className="m-burger jc-entete-bouton"
            type="button"
            onClick={() => setOuvert((v) => !v)}
            aria-expanded={ouvert}
            aria-controls="menu-jessica"
            aria-label="Ouvrir ou fermer le menu"
          >
            <svg width="24" height="16" viewBox="0 0 24 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M0 1h24M0 8h24M0 15h24" />
            </svg>
          </button>
        </div>
      </div>
      {ouvert && (
        <nav id="menu-jessica" className="m-menu jc-menu-nav" aria-label="Menu" onClick={fermer}>
          <Link className="jc-menu-lien" href="/">Accueil</Link>
          <Link className="jc-menu-lien" href="/jessica-contentin/cabinet">Le cabinet</Link>
          <Link className="jc-menu-lien" href="/#seances">Consultations</Link>
          <Link className="jc-menu-lien" href="/jessica-contentin/consultations">Tarifs</Link>
          <Link className="jc-menu-lien" href="/jessica-contentin/methode">Ma méthode</Link>
          <Link className="jc-menu-lien" href="/#ressources">Nevo</Link>
          <Link className="jc-menu-lien" href="/#contact">Contact</Link>
          <div className="jc-menu-bloc"><a className="b-d jc-menu-lien-2" href={RDV}>Prendre rendez-vous</a></div>
        </nav>
      )}
    </header>
  );
}
