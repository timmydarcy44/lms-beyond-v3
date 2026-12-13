import type { CfaSpecialization } from "@/lib/cfa-applications";

const BADGE_BASE =
  "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges";

function storageBadge(folder: string, file: string): string {
  return `${BADGE_BASE}/${encodeURIComponent(folder)}/${encodeURIComponent(file)}`;
}

export type MedicoSocialProgram = {
  specialization: CfaSpecialization;
  path: string;
  track: "rpms" | "sama";
  accent: string;
  heroTitle: string;
  titlePrepared: string;
  levelLine: string;
  chips: string[];
  punchline: [string, string];
  intro: string;
  modelLevelTitle: string;
  modelLevelText: string;
  modelSpecTitle: string;
  modelSpecText: string;
  specHeading: [string, string];
  specLead: string;
  specBody: [string, string];
  badges: Array<{ code: string; title: string; description: string; skills: string; image: string }>;
  fundamentals: Array<{ number: string; title: string; items: string[] }>;
  referentielEyebrow: string;
  ccpsNote: string;
  ccps: Array<{ code: string; title: string; items: string[] }>;
  practiceLine: string;
  projectEyebrow: string;
  projectHeading: string;
  projectBody: string;
  projectSteps: string[];
  practiceBoxes: string[];
  jobsHeading: string;
  jobs: string[];
  jobsWhere: string;
  jobsAfter: string;
  admissionHeading: string;
  entryLevel: string;
  prerequisites: string;
  admission: string;
  accessLine: string;
  priceLine: string;
  applyLabel: string;
  rncp: string;
  titleCode: string;
};

export const RPMS_MEDICO_SOCIAL: MedicoSocialProgram = {
  specialization: "rpms_medico_social",
  path: "/ecole/rpms/pilotage-medico-social",
  track: "rpms",
  accent: "#1B6B5A",
  heroTitle: "Pilotage médico-social",
  titlePrepared: "Responsable de petite ou moyenne structure",
  levelLine: "Niveau Bac+2 · Titre du Ministère du Travail",
  chips: ["Niveau Bac+2", "Alternance", "Caen", "Médico-social"],
  punchline: ["Faire tourner une structure.", "Faire grandir un projet."],
  intro:
    "Préparez ce titre professionnel et apprenez à diriger une structure médico-sociale : équipe, offre, financements et qualité, avec l’appui de l’IA.",
  modelLevelTitle: "Une certification de niveau 5",
  modelLevelText:
    "Responsable de petite ou moyenne structure · Niveau 5. RNCP 38575 · Ministère du Travail. Code titre TP-00169.",
  modelSpecTitle: "Une spécialisation métier",
  modelSpecText: "Pilotage médico-social, conçue avec des professionnels du secteur.",
  specHeading: ["Pilotage médico-social.", "Piloter la structure."],
  specLead: "Comprendre le secteur. Piloter la structure.",
  specBody: [
    "La spécialisation Pilotage médico-social développe des compétences complémentaires au titre RPMS pour diriger une structure médico-sociale : cadre réglementaire, financements, qualité et pilotage.",
    "CPOM, appels à projets, bientraitance, intelligence artificielle : chaque décision sert l’accompagnement. Chaque compétence est validée par un Open Badge Byound.",
  ],
  badges: [
    {
      code: "ENV",
      title: "Environnement médico-social",
      description: "Comprendre les acteurs, le cadre réglementaire et les droits des usagers.",
      skills: "Acteurs et dispositifs · Loi 2002-2 · Droits des usagers · Département et ARS · Services autonomie à domicile",
      image: storageBadge("RPMS Medico social", "environnement medico social.png"),
    },
    {
      code: "FIN",
      title: "Financements & tarification",
      description: "Comprendre le modèle économique et dialoguer avec les financeurs.",
      skills: "CPOM · Tarification ARS et Département · APA et PCH · Budget prévisionnel médico-social (EPRD)",
      image: storageBadge("RPMS Medico social", "financement.png"),
    },
    {
      code: "QUA",
      title: "Qualité & bientraitance",
      description: "Piloter la démarche qualité et l’amélioration continue.",
      skills: "Référentiel HAS · Évaluation des établissements · Bientraitance · Événements indésirables · Conseil de la vie sociale",
      image: storageBadge("RPMS Medico social", "qualite.png"),
    },
    {
      code: "IA",
      title: "IA & pilotage médico-social",
      description: "Utiliser l’IA pour analyser, rédiger et décider plus vite, sous contrôle humain.",
      skills: "Rapports d’activité · Réponses aux appels à projets · Tableaux de bord · Synthèses · Données et RGPD · Éthique",
      image: storageBadge("RPMS Medico social", "ia et pilotage.png"),
    },
  ],
  fundamentals: [
    {
      number: "01",
      title: "Direction & équipe",
      items: [
        "Vision de la structure",
        "Acteurs du territoire",
        "Recrutement et intégration",
        "Animation et entretiens",
        "Qualité de vie au travail",
      ],
    },
    {
      number: "02",
      title: "Offre & organisation",
      items: [
        "Adapter l’offre à la demande",
        "Diffusion de l’offre",
        "Organisation de la production",
        "Démarche qualité",
        "Développement durable",
      ],
    },
    {
      number: "03",
      title: "Gestion & rapport d’activité",
      items: [
        "Analyse du bilan",
        "Compte de résultat",
        "Indicateurs de gestion",
        "Rapport d’activité",
        "Présentation aux instances",
      ],
    },
  ],
  referentielEyebrow: "Référentiel RPMS",
  ccpsNote: "3 activités types · 9 compétences · 210 h en entreprise minimum, couvertes par l’alternance",
  ccps: [
    {
      code: "CCP 01",
      title: "Diriger une structure avec une équipe",
      items: [
        "Développer une vision systémique de la structure dans son environnement",
        "Inscrire la structure dans son territoire",
        "Manager et animer une équipe",
      ],
    },
    {
      code: "CCP 02",
      title: "Mettre en œuvre l’objet social de la structure",
      items: [
        "Adapter l’offre de la structure à la demande",
        "Organiser et développer la diffusion de l’offre",
        "Organiser la production",
      ],
    },
    {
      code: "CCP 03",
      title: "Établir et présenter un rapport d’activité de la structure",
      items: [
        "Analyser le bilan de la structure",
        "Analyser le compte de résultat de la structure",
        "Rédiger le rapport d’activité de la structure",
      ],
    },
  ],
  practiceLine: "Ateliers, cas réels, labo gestion (budgets, tableaux de bord, IA) et challenges terrain",
  projectEyebrow: "Le projet Pilotage médico-social",
  projectHeading: "Analyser. Piloter. Rendre compte.",
  projectBody:
    "Une association d’aide à domicile prépare son rapport d’activité et son projet de développement pour ses financeurs.",
  projectSteps: [
    "Diagnostiquer",
    "Cartographier",
    "Adapter l’offre",
    "Organiser",
    "Analyser les comptes",
    "Rédiger",
    "Présenter",
  ],
  practiceBoxes: ["Ateliers", "Cas réels", "Labo gestion", "Challenges"],
  jobsHeading: "Dans l’univers du médico-social.",
  jobs: [
    "Responsable de structure",
    "Responsable d’antenne",
    "Adjoint(e) de direction",
    "Responsable de pôle",
    "Responsable d’agence",
    "Délégué(e) d’association",
  ],
  jobsWhere: "Associations · Services à domicile · Structures d’accompagnement · Petites structures privées et publiques.",
  jobsAfter:
    "Et après ? La direction de certains établissements sociaux et médico-sociaux exige une qualification spécifique.",
  admissionHeading: "Diriger avec du sens.",
  entryLevel: "Niveau 4 — Bac ou équivalent",
  prerequisites:
    "Être titulaire d’un diplôme ou titre de niveau 4 (Bac ou équivalent). Maîtriser l’expression écrite et orale en français et disposer des compétences numériques de base.",
  admission: "Dossier · Entretien individuel · Positionnement",
  accessLine:
    "12 mois · 1 jour par semaine ou 1 semaine par mois en centre · Caen · Présentiel et/ou distanciel. Délai d’accès : jusqu’à 3 mois après la rentrée.",
  priceLine:
    "Coût de la formation : 5 100 € TTC. Gratuit pour l’alternant (prise en charge OPCO). Financement personnel, CPF, France Travail : sur devis.",
  applyLabel: "Candidater à Pilotage médico-social",
  rncp: "38575",
  titleCode: "TP-00169",
};

export const SAMA_MEDICO_SOCIAL: MedicoSocialProgram = {
  specialization: "sama_medico_social",
  path: "/ecole/sama/secretariat-medico-social",
  track: "sama",
  accent: "#2A6F97",
  heroTitle: "Secrétariat médico-social",
  titlePrepared: "Secrétaire assistant médico-administratif",
  levelLine: "Niveau Bac · Titre du Ministère du Travail",
  chips: ["Niveau Bac", "Alternance", "Caen", "Médico-social"],
  punchline: ["Chaque accueil compte.", "Chaque dossier aussi."],
  intro:
    "Préparez ce titre professionnel et devenez le pivot administratif des établissements qui accompagnent les personnes âgées, en situation de handicap ou fragiles.",
  modelLevelTitle: "Une certification de niveau 4",
  modelLevelText:
    "Secrétaire assistant médico-administratif · Niveau 4. RNCP 40800 · Ministère du Travail. Code titre TP-00057.",
  modelSpecTitle: "Une spécialisation métier",
  modelSpecText: "Secrétariat médico-social, conçue avec des professionnels du secteur.",
  specHeading: ["Secrétariat médico-social.", "Accompagner chaque usager."],
  specLead: "Connaître le secteur. Accompagner chaque usager.",
  specBody: [
    "La spécialisation Secrétariat médico-social développe des compétences complémentaires au titre SAMA pour exercer dans les établissements médico-sociaux : dispositifs, aides, publics et outils.",
    "Dossiers d’aides, publics fragiles, intelligence artificielle : chaque accueil devient un levier d’accompagnement. Chaque compétence est validée par un Open Badge Byound.",
  ],
  badges: [
    {
      code: "ENV",
      title: "Environnement médico-social",
      description: "Se repérer dans les établissements et services médico-sociaux.",
      skills: "EHPAD, IME, services à domicile · ARS, Département, MDPH · Loi 2002-2 · Droits des usagers · Projet personnalisé",
      image: storageBadge("SAMA", "exec-e0930990-f5ac-4603-8399-a7d2c9bf5122.png"),
    },
    {
      code: "AID",
      title: "Aides & accès aux droits",
      description: "Monter les dossiers d’aides des usagers et de leurs familles.",
      skills: "APA · PCH · Dossiers MDPH · Aide sociale à l’hébergement · Accompagnement des familles",
      image: storageBadge("SAMA", "aides et acces aux droits.png"),
    },
    {
      code: "ACC",
      title: "Accueil des publics fragiles",
      description: "Accompagner les publics fragiles et leurs proches avec justesse.",
      skills: "Personnes âgées et troubles cognitifs · Familles et aidants · Protection des majeurs · Prévention de la maltraitance",
      image: storageBadge("SAMA", "accueil des publics fragiles.png"),
    },
    {
      code: "IA",
      title: "IA au secrétariat",
      description: "Transcrire, rédiger et gagner du temps grâce à l’IA, sous contrôle humain.",
      skills: "Assistants IA et prompts · Comptes rendus et synthèses · Courriers · Vérification des contenus · Confidentialité et IA",
      image: storageBadge("SAMA", "IA au secretariat.png"),
    },
  ],
  fundamentals: [
    {
      number: "01",
      title: "Accueil & orientation",
      items: [
        "Accueil physique et téléphonique",
        "Analyse de la demande",
        "Situations difficiles d’accueil",
        "Handicap et accessibilité",
        "Identitovigilance",
      ],
    },
    {
      number: "02",
      title: "Plannings & prise en charge",
      items: [
        "Agendas des professionnels",
        "Plateformes de rendez-vous",
        "Constitution du dossier",
        "Logiciel métier et SESAM-Vitale",
        "Feuilles de soins électroniques",
      ],
    },
    {
      number: "03",
      title: "Dossier & écrits médicaux",
      items: [
        "Suivi du dossier patient",
        "Terminologie médicale",
        "Transcription et mise en forme",
        "Transmissions écrites",
        "Accès au dossier médical",
      ],
    },
  ],
  referentielEyebrow: "Référentiel SAMA",
  ccpsNote: "CCP validables séparément · 2 activités types · 7 compétences professionnelles",
  ccps: [
    {
      code: "CCP 01",
      title: "Assurer l’accueil du patient et les activités administratives courantes d’une structure médicale",
      items: [
        "Accueillir, renseigner et orienter un patient",
        "Gérer les plannings et les agendas des professionnels de santé",
        "Réaliser la prise en charge administrative et financière du patient",
        "Transmettre par écrit des informations administratives et médicales à l’interne et à l’externe",
      ],
    },
    {
      code: "CCP 02",
      title: "Assister les professionnels de santé d’une structure médicale dans le suivi et la coordination du parcours du patient",
      items: [
        "Assurer le suivi médico-administratif du dossier patient",
        "Transcrire, vérifier et mettre en forme des documents médicaux",
        "Renseigner sur l’accès au dossier médical du patient ou préparer les éléments",
      ],
    },
  ],
  practiceLine: "Ateliers, cas d’établissements, labo accueil (simulations et outils IA) et challenges terrain",
  projectEyebrow: "Le projet Secrétariat médico-social",
  projectHeading: "Accueillir. Organiser. Coordonner.",
  projectBody:
    "Un EHPAD réorganise son accueil et son secrétariat. L’apprenant conçoit l’organisation complète, de la demande d’admission au suivi du dossier.",
  projectSteps: ["Accueillir", "Orienter", "Planifier", "Constituer le dossier", "Monter les aides", "Transmettre", "Coordonner"],
  practiceBoxes: ["Ateliers", "Cas réels", "Labo accueil", "Challenges"],
  jobsHeading: "Où exercer.",
  jobs: [
    "Secrétaire médical(e)",
    "Secrétaire assistant(e) médical(e)",
    "Secrétaire administratif(ve) et médical(e)",
    "Assistant(e) médico-administratif(ve)",
  ],
  jobsWhere:
    "Hôpitaux et cliniques · Cabinets et maisons de santé · Et, avec la spécialisation : EHPAD, établissements pour personnes handicapées, services à domicile.",
  jobsAfter: "Et après ? Bac+2 Responsable de petite ou moyenne structure, spécialisation Pilotage médico-social.",
  admissionHeading: "Le premier visage de l’accompagnement.",
  entryLevel: "Niveau 3 — CAP, BEP ou équivalent",
  prerequisites:
    "Être titulaire d’un diplôme ou titre de niveau 3 (CAP, BEP ou équivalent). Maîtriser l’expression écrite et orale en français et disposer des compétences numériques de base.",
  admission: "Dossier · Entretien individuel · Positionnement",
  accessLine:
    "12 mois · 1 jour par semaine ou 1 semaine par mois en centre · Caen · Présentiel et/ou distanciel. Délai d’accès : jusqu’à 3 mois après la rentrée.",
  priceLine:
    "Coût de la formation : 5 000 € TTC. Gratuit pour l’alternant (prise en charge OPCO). Financement personnel, CPF, France Travail : sur devis.",
  applyLabel: "Candidater à Secrétariat médico-social",
  rncp: "40800",
  titleCode: "TP-00057",
};
