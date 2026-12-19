"use client";

import { useState } from "react";
import { GOOGLE_RATING, GOOGLE_REVIEW_COUNT, GOOGLE_REVIEWS_URL } from "@/lib/jessica-contentin/google-reviews-data";

const AVIS = [
  { nom: "Camille", texte: "Dès la première séance, je me suis sentie de suite en confiance, écoutée, comprise et épaulée." },
  { nom: "Elisa", texte: "Jessica s’adapte à notre rythme et nous propose plusieurs options afin de voir ce qui pourrait le mieux nous aider." },
  { nom: "Naomi", texte: "Personne très à l’écoute et attentive à nos besoins, elle m’aide très régulièrement." },
];

export default function Avis() {
  const [actif, setActif] = useState(0);

  return (
    <div className="av jc-avis-bloc">
      <div className="jc-avis-bloc-2">
        {AVIS.map((avis, i) => (
          <figure key={avis.nom} aria-hidden={i !== actif} className="jc-avis-avis" data-actif={i === actif}>
            <blockquote className="jc-avis-citation">{`«\u00a0${avis.texte}\u00a0»`}</blockquote>
          </figure>
        ))}
      </div>
      <div className="jc-avis-bloc-3">
        {AVIS.map((avis, i) => (
          <button
            key={avis.nom}
            type="button"
            onClick={() => setActif(i)}
            aria-pressed={i === actif}
            className="a-b jc-avis-bouton"
          >
            {avis.nom}
          </button>
        ))}
        <a className="jc-avis-texte" href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer">
          {`Avis Google · ${GOOGLE_RATING}/5 · ${GOOGLE_REVIEW_COUNT}\u00a0avis`}
        </a>
      </div>
    </div>
  );
}
