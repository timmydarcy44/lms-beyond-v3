import { sentenceCaseTitle } from "@/lib/copy/sentence-case";
import type { SurMesureOrgContext } from "@/lib/training-courses/surmesure-org-context";

export type SectorPlay = {
  id: string;
  title: string;
  problem: string;
  audience: string;
  brief: string;
};

export type SectorPack = {
  id: string;
  label: string;
  plays: SectorPlay[];
};

function blob(ctx: SurMesureOrgContext) {
  return `${ctx.name ?? ""} ${ctx.sector ?? ""} ${ctx.naf ?? ""}`.toLocaleLowerCase("fr-FR");
}

function naf4(ctx: SurMesureOrgContext) {
  return String(ctx.naf ?? "").replace(/\D/g, "").slice(0, 4);
}

function play(id: string, title: string, problem: string, audience: string, brief: string): SectorPlay {
  return {
    id,
    title: sentenceCaseTitle(title),
    problem,
    audience,
    brief,
  };
}

const BAILLEUR: SectorPack = {
  id: "bailleur-social",
  label: "Bailleur social / habitat",
  plays: [
    play(
      "bailleur-tensions",
      "Gérer les situations tendues avec les locataires",
      "Agressivité, troubles de jouissance, porte-à-porte : les équipes de proximité sortent souvent de l’entretien sans cadre.",
      "Gardiens, chargés de clientèle, personnel de proximité",
      "Bailleur social. Public : gardiens et conseillers habitat. Objectif : désescalade, cadre clair, sortie d’entretien sans rupture, cas de voisinage et d’occupation. Pas de RSE générique.",
    ),
    play(
      "bailleur-impaye",
      "Conduire un entretien d’impayé sans rompre la relation",
      "Recouvrer tout en évitant le contentieux trop tôt : l’entretien d’impayé est le point de rupture le plus fréquent.",
      "Recouvrement amiable, conseillers habitat",
      "Bailleur social. Entretien d’impayé : script, signes de fragilité, orientation CCAS / partenaires, sans jouer l’assistante sociale. Public recouvrement amiable.",
    ),
    play(
      "bailleur-manager",
      "Manager une équipe de proximité",
      "Astreintes, consignes siège vs terrain, équipes éclatées : les chefs d’agence arbitrent sans rituel managérial.",
      "Chefs d’agence, responsables de site",
      "Bailleur social. Manager gardiens, techniciens et conseillers : briefing, feedback, protection de l’équipe, arbitrage siège / terrain.",
    ),
    play(
      "bailleur-handicap",
      "Accueillir un locataire en situation de handicap et adapter le parcours",
      "Obligation d’accueil et malaise des équipes : on promet trop ou trop peu, sans coordination.",
      "Accueil, attribution, proximité",
      "Bailleur social. Handicap et parcours locataire : ce qu’on peut promettre, posture d’accueil, coordination interne. Pas de cours juridique.",
    ),
  ],
};

const PRINT: SectorPack = {
  id: "imprimerie",
  label: "Imprimerie / print",
  plays: [
    play(
      "print-client",
      "Piloter un brief client jusqu’à la livraison",
      "Les écarts brief / BAT / délai créent des tensions commerciales et atelier.",
      "Chefs de projet, commerciaux, conducteurs",
      "Imprimerie. Chaîne brief, validation, alerte délai, langage commun commercial / production.",
    ),
    play(
      "print-atelier",
      "Manager un atelier sous contrainte de délai",
      "Priorités qui bougent, équipes en 2×8, qualité vs urgence.",
      "Responsables d’atelier, chefs d’équipe",
      "Imprimerie. Management d’atelier : priorisation, feedback court, qualité sous urgence.",
    ),
    play(
      "print-feedback",
      "Faire un feedback utile entre commercial et production",
      "Le « c’est pas ce qui était demandé » revient sans méthode d’entretien.",
      "Commerciaux, chefs de projet, production",
      "Imprimerie. Feedback inter-métiers, faits observables, accord sur le prochain BAT.",
    ),
  ],
};

const SPORT: SectorPack = {
  id: "sport",
  label: "Sport / club / événement",
  plays: [
    play(
      "sport-accueil",
      "Accueillir adhérents et partenaires sans friction",
      "Pics d’affluence, réclamations, bénévoles et salariés mélangés.",
      "Accueil, conseillers, coordinateurs",
      "Structure sportive. Accueil, réclamation, posture, relais interne. Titres en phrase, pas « Le Business Sportif ».",
    ),
    play(
      "sport-encadrement",
      "Encadrer une équipe mixte salariés et bénévoles",
      "Autorité floue, consignes non tenues le week-end.",
      "Responsables de site, coordinateurs",
      "Club / événement sportif. Manager salariés et bénévoles : consigne, feedback, cadre.",
    ),
    play(
      "sport-partenaires",
      "Préparer un entretien partenaire ou collectivité",
      "Les dossiers se jouent à l’oral, souvent improvisé.",
      "Direction, développement, responsables de site",
      "Sport. Entretien partenaire / collectivité : préparation, preuves, suite d’action.",
    ),
  ],
};

const GENERIC: SectorPack = {
  id: "generique",
  label: "Management et relation de travail",
  plays: [
    play(
      "gen-feedback",
      "Mener un feedback clair en situation réelle",
      "Les entretiens restent vagues : ni fait, ni demande, ni suite.",
      "Managers de proximité",
      "Managers de proximité. Feedback factuel, demande, suivi. Ancré dans le quotidien de l’entreprise.",
    ),
    play(
      "gen-entretien",
      "Conduire un entretien difficile sans perdre le cadre",
      "Recadrage, sous-performance, tension : le manager fuit ou durcit.",
      "Managers, RH de proximité",
      "Entretien difficile (recadrage, tension). Cadre, écoute, décision. Public managers.",
    ),
    play(
      "gen-equipe",
      "Animer une équipe au quotidien",
      "Réunions trop longues, priorités floues, charge mal répartie.",
      "Managers de proximité",
      "Animation d’équipe : rituel court, priorités, répartition de charge, clôture d’action.",
    ),
  ],
};

export function resolveSectorPack(ctx: SurMesureOrgContext | null | undefined): SectorPack {
  if (!ctx) return GENERIC;
  const text = blob(ctx);
  const code = naf4(ctx);

  if (
    ["6820", "6832", "8110"].includes(code) ||
    /bailleur|logement social|habitat social|\bhlm\b|\boph\b|\besh\b|office public de l['’]habitat|fonci[eè]re logement/.test(
      text,
    )
  ) {
    return BAILLEUR;
  }
  if (["1812", "1813", "1814"].includes(code) || /imprim|print|reprograph/.test(text)) {
    return PRINT;
  }
  if (["9311", "9312", "9313", "9319"].includes(code) || /\bsport\b|club sportif|événement sport/.test(text)) {
    return SPORT;
  }
  return GENERIC;
}

export function formatSectorPackForPrompt(pack: SectorPack) {
  return [
    `Secteur retenu : ${pack.label}`,
    "Problématiques typiques (s’en servir, ne pas diluer) :",
    ...pack.plays.map((item) => `- ${item.title} — ${item.problem} (public : ${item.audience})`),
  ].join("\n");
}
