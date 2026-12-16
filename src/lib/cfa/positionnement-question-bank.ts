export type PositionnementTitre = "ntc" | "mem" | "rem" | "rdc" | "rpms" | "sama";

export type PositionnementBankSection = "culture" | "secteur" | "metier";

export type PositionnementBankItem = {
  id: string;
  section: PositionnementBankSection;
  prompt: string;
  /** Première option = bonne réponse (mélangée à l’affichage). */
  options: [string, string, string, string];
};

export const SECTION_LABELS: Record<PositionnementBankSection, string> = {
  culture: "Culture générale",
  secteur: "Le secteur",
  metier: "Le métier",
};

const NTC: PositionnementBankItem[] = [
  {
    id: "ntc-c1",
    section: "culture",
    prompt: "Un titre professionnel NTC, c’est principalement :",
    options: [
      "Une certification du ministère du Travail, de niveau Bac+2, tournée vers le métier",
      "Un diplôme de l’Éducation nationale en deux ans",
      "Une formation interne d’entreprise, sans reconnaissance nationale",
      "Un master commercial réservé aux bac+3",
    ],
  },
  {
    id: "ntc-c2",
    section: "culture",
    prompt: "En B2B, « qualifier un prospect » signifie surtout :",
    options: [
      "Vérifier le besoin, le budget, le décideur et le calendrier avant d’avancer",
      "Envoyer une brochure à toute la base e-mail",
      "Baisser le prix dès le premier appel",
      "Inscrire le contact dans le CRM sans le rappeler",
    ],
  },
  {
    id: "ntc-c3",
    section: "culture",
    prompt: "Une objection client, c’est :",
    options: [
      "Une réserve à entendre et à traiter, pas forcément un refus définitif",
      "La preuve qu’il faut arrêter la conversation",
      "Un signal pour facturer tout de suite",
      "Un motif de rupture du contrat d’apprentissage",
    ],
  },
  {
    id: "ntc-c4",
    section: "culture",
    prompt: "Un KPI commercial sert à :",
    options: [
      "Mesurer l’activité (appels, rendez-vous, taux de transformation, panier…)",
      "Remplacer le manager dans les entretiens",
      "Calculer uniquement le SMIC de l’apprenti",
      "Classer les clients par ordre alphabétique",
    ],
  },
  {
    id: "ntc-s1",
    section: "secteur",
    prompt: "Dans une relation commerciale B2B, le « décideur » est :",
    options: [
      "La personne qui a le pouvoir d’acheter ou de faire signer",
      "Toujours l’accueil de l’entreprise",
      "Uniquement le comptable",
      "Le concurrent le plus visible",
    ],
  },
  {
    id: "ntc-s2",
    section: "secteur",
    prompt: "La veille commerciale, c’est :",
    options: [
      "Suivre le marché, les concurrents et les signaux d’opportunité",
      "Attendre que le client rappelle",
      "Archiver les factures de l’année précédente",
      "Changer de CRM tous les mois",
    ],
  },
  {
    id: "ntc-s3",
    section: "secteur",
    prompt: "Un CRM sert surtout à :",
    options: [
      "Suivre les contacts, les relances et l’historique de la relation",
      "Remplacer une proposition commerciale",
      "Calculer les congés de l’équipe",
      "Héberger le site vitrine de l’entreprise",
    ],
  },
  {
    id: "ntc-s4",
    section: "secteur",
    prompt: "Inbound et outbound, c’est la différence entre :",
    options: [
      "Le client qui vient vers vous, et vous qui allez vers le client",
      "Le magasin physique et la boutique en ligne",
      "Le devis et la facture",
      "Le CDI et l’apprentissage",
    ],
  },
  {
    id: "ntc-m1",
    section: "metier",
    prompt: "Le rôle d’un négociateur technico-commercial, c’est surtout :",
    options: [
      "Comprendre le besoin, proposer une offre et conclure, en s’appuyant sur le produit",
      "Tenir uniquement la caisse d’un magasin",
      "Gérer la paie de l’équipe",
      "Rédiger le règlement intérieur",
    ],
  },
  {
    id: "ntc-m2",
    section: "metier",
    prompt: "Une proposition commerciale solide contient en général :",
    options: [
      "Le besoin, l’offre, le prix, les conditions et la prochaine étape",
      "Uniquement un tarif hors contexte",
      "Le planning des congés de l’équipe",
      "La liste des actionnaires",
    ],
  },
  {
    id: "ntc-m3",
    section: "metier",
    prompt: "La fidélisation, dans le référentiel NTC, vise à :",
    options: [
      "Garder et développer le client après la première vente",
      "Changer de portefeuille tous les trimestres",
      "Éviter tout suivi après signature",
      "Remplacer le service après-vente par un SMS unique",
    ],
  },
  {
    id: "ntc-m4",
    section: "metier",
    prompt: "La prospection multicanale, c’est :",
    options: [
      "Combiner téléphone, e-mail, réseaux, terrain… selon la cible",
      "N’utiliser qu’un salon annuel",
      "Attendre les candidatures spontanées",
      "Publier un seul post puis s’arrêter",
    ],
  },
];

const MEM: PositionnementBankItem[] = [
  {
    id: "mem-c1",
    section: "culture",
    prompt: "En magasin, le merchandising désigne surtout :",
    options: [
      "La mise en valeur de l’offre pour faciliter l’achat",
      "La négociation du bail commercial",
      "Le calcul des charges sociales",
      "La rédaction du contrat d’apprentissage",
    ],
  },
  {
    id: "mem-c2",
    section: "culture",
    prompt: "La démarque, c’est :",
    options: [
      "Les pertes (vol, casse, erreurs) qui pèsent sur la rentabilité",
      "La remise officielle négociée avec un fournisseur",
      "Le bonus du manager",
      "L’ouverture du dimanche",
    ],
  },
  {
    id: "mem-c3",
    section: "culture",
    prompt: "Un manager de rayon est d’abord responsable :",
    options: [
      "De l’équipe, de l’offre et du résultat de son espace de vente",
      "Uniquement de la communication nationale de l’enseigne",
      "Du siège social de l’entreprise",
      "Des contentieux juridiques du groupe",
    ],
  },
  {
    id: "mem-c4",
    section: "culture",
    prompt: "Un tableau de bord magasin sert à :",
    options: [
      "Suivre ventes, marge, fréquentation et écarts pour décider",
      "Remplacer les entretiens d’équipe",
      "Afficher uniquement le planning des pauses",
      "Classer les tickets de caisse par couleur",
    ],
  },
  {
    id: "mem-s1",
    section: "secteur",
    prompt: "Dans le commerce de détail, « l’expérience client » recouvre :",
    options: [
      "Accueil, parcours en magasin, conseil, attente et après-vente",
      "Uniquement le site e-commerce du groupe",
      "Le contrat avec le bailleur",
      "La publicité TV nationale",
    ],
  },
  {
    id: "mem-s2",
    section: "secteur",
    prompt: "Gérer les stocks, c’est principalement :",
    options: [
      "Avoir le bon produit, au bon moment, sans surplus inutile",
      "Commander le maximum pour ne jamais manquer",
      "Laisser le fournisseur décider seul",
      "Ne jamais inventorier",
    ],
  },
  {
    id: "mem-s3",
    section: "secteur",
    prompt: "La marge d’un rayon, c’est :",
    options: [
      "La différence entre le prix de vente et le coût d’achat (et charges liées)",
      "Le chiffre d’affaires brut sans les retours",
      "Le nombre de clients du samedi",
      "Le loyer du centre commercial",
    ],
  },
  {
    id: "mem-s4",
    section: "secteur",
    prompt: "La prévention des risques en magasin concerne surtout :",
    options: [
      "Sécurité des personnes, des biens et des situations de travail",
      "Uniquement le référencement des nouveautés",
      "Le choix de la musique d’ambiance",
      "La couleur des sacs cabas",
    ],
  },
  {
    id: "mem-m1",
    section: "metier",
    prompt: "Animer une équipe de vente, c’est notamment :",
    options: [
      "Fixer des priorités, briefer, accompagner et faire un retour",
      "Faire le rayon seul pour aller plus vite",
      "Éviter toute réunion",
      "Laisser chacun sans consignes",
    ],
  },
  {
    id: "mem-m2",
    section: "metier",
    prompt: "Un planning rayon bien fait vise à :",
    options: [
      "Couvrir les heures d’affluence avec les bonnes compétences",
      "Donner les mêmes horaires à tout le monde, toujours",
      "Minimiser la présence le week-end quoi qu’il arrive",
      "Remplacer les entretiens individuels",
    ],
  },
  {
    id: "mem-m3",
    section: "metier",
    prompt: "L’accueil en magasin, dans le référentiel MEM, c’est :",
    options: [
      "Un geste professionnel : disponibilité, écoute, orientation dans l’offre",
      "Un détail facultatif si les prix sont bas",
      "Uniquement le sourire à la caisse",
      "Une tâche réservée au siège",
    ],
  },
  {
    id: "mem-m4",
    section: "metier",
    prompt: "Analyser les ventes d’un rayon sert à :",
    options: [
      "Repérer ce qui marche, ce qui stagne, et ajuster l’offre ou l’équipe",
      "Justifier de ne plus parler aux clients",
      "Remplacer l’inventaire",
      "Choisir le logo de l’enseigne",
    ],
  },
];

const REM: PositionnementBankItem[] = [
  {
    id: "rem-c1",
    section: "culture",
    prompt: "Déléguer, en management, c’est :",
    options: [
      "Confier une mission avec un cadre clair, puis suivre le résultat",
      "Se décharger sans consigne ni point d’étape",
      "Faire le travail à la place de la personne",
      "Éviter toute responsabilité",
    ],
  },
  {
    id: "rem-c2",
    section: "culture",
    prompt: "Un feedback utile est surtout :",
    options: [
      "Factuel, régulier, et tourné vers ce qui doit changer ou continuer",
      "Un jugement de personne, une fois par an",
      "Un message dans le groupe sans destinataire",
      "Une sanction automatique",
    ],
  },
  {
    id: "rem-c3",
    section: "culture",
    prompt: "Un indicateur de performance sert à :",
    options: [
      "Voir l’écart entre l’objectif et le réel pour décider",
      "Remplacer le dialogue avec l’équipe",
      "Classer les collaborateurs par ancienneté seule",
      "Remplir un tableau jamais relu",
    ],
  },
  {
    id: "rem-c4",
    section: "culture",
    prompt: "La conduite du changement, c’est :",
    options: [
      "Accompagner les personnes et l’organisation quand les pratiques évoluent",
      "Imposer une nouveauté sans explication",
      "Changer d’outil tous les lundis",
      "Attendre que le problème disparaisse",
    ],
  },
  {
    id: "rem-s1",
    section: "secteur",
    prompt: "Dans une petite structure, le manager de proximité :",
    options: [
      "Relie les objectifs de la direction et le travail réel de l’équipe",
      "Ne s’occupe que de la communication externe",
      "Remplace le service paie",
      "N’intervient qu’en cas de conflit juridique",
    ],
  },
  {
    id: "rem-s2",
    section: "secteur",
    prompt: "Un reporting d’activité vise à :",
    options: [
      "Donner une vision claire et à jour pour piloter",
      "Produire un document illisible une fois par an",
      "Cacher les écarts",
      "Remplacer les réunions d’équipe",
    ],
  },
  {
    id: "rem-s3",
    section: "secteur",
    prompt: "Le suivi budgétaire, pour un responsable d’équipe, c’est :",
    options: [
      "Suivre les dépenses et recettes de son périmètre, et alerter tôt",
      "Signer les comptes annuels du groupe",
      "Ignorer les chiffres tant que l’ambiance est bonne",
      "Laisser uniquement la banque décider",
    ],
  },
  {
    id: "rem-s4",
    section: "secteur",
    prompt: "Un conflit d’équipe bien géré commence par :",
    options: [
      "Écouter les faits, recadrer le cadre de travail, chercher une issue",
      "Prendre parti publiquement dès la première rumeur",
      "Ignorer jusqu’à la démission",
      "Changer tout le monde de poste le jour même",
    ],
  },
  {
    id: "rem-m1",
    section: "metier",
    prompt: "Fixer des priorités d’équipe, c’est :",
    options: [
      "Choisir ce qui doit être fait d’abord, et ce qui peut attendre",
      "Tout mettre au même niveau d’urgence",
      "Laisser chacun inventer sa liste",
      "Travailler uniquement le soir",
    ],
  },
  {
    id: "rem-m2",
    section: "metier",
    prompt: "Une réunion d’équipe utile a surtout :",
    options: [
      "Un objectif, un ordre du jour, des décisions et un suivi",
      "Une heure de parole sans conclusion",
      "Un monologue sans questions",
      "Aucun compte rendu",
    ],
  },
  {
    id: "rem-m3",
    section: "metier",
    prompt: "L’amélioration continue, c’est :",
    options: [
      "Corriger un peu chaque semaine plutôt que d’attendre une crise",
      "Changer toute l’organisation d’un coup, une fois",
      "Ne jamais documenter les erreurs",
      "Attendre une inspection externe",
    ],
  },
  {
    id: "rem-m4",
    section: "metier",
    prompt: "Organiser le travail, dans le référentiel, c’est :",
    options: [
      "Répartir missions, temps et responsabilités de façon lisible",
      "Empiler les urgences sans plan",
      "Tout centraliser sans expliquer",
      "Travailler sans planning",
    ],
  },
];

const RDC: PositionnementBankItem[] = [
  {
    id: "rdc-c1",
    section: "culture",
    prompt: "Le business development, c’est surtout :",
    options: [
      "Trouver et faire grandir des relais de croissance (clients, partenaires, canaux)",
      "Tenir uniquement la comptabilité",
      "Gérer les stocks d’un magasin",
      "Animer les réseaux sociaux internes",
    ],
  },
  {
    id: "rdc-c2",
    section: "culture",
    prompt: "Un pipeline commercial représente :",
    options: [
      "Les opportunités en cours, étape par étape jusqu’à la signature",
      "La liste des congés de l’équipe",
      "Le catalogue produits imprimé",
      "Le planning de formation Qualiopi",
    ],
  },
  {
    id: "rdc-c3",
    section: "culture",
    prompt: "Une proposition de valeur, c’est :",
    options: [
      "Ce que vous apportez de distinctif au client, face à ses alternatives",
      "Le prix le plus bas du marché, toujours",
      "Le slogan de la marque, sans lien avec le besoin",
      "La remise exceptionnelle du mois",
    ],
  },
  {
    id: "rdc-c4",
    section: "culture",
    prompt: "Le ROI d’une action commerciale, c’est :",
    options: [
      "Le retour obtenu par rapport à ce que l’action a coûté",
      "Le nombre de likes d’un post",
      "Le temps passé en réunion",
      "Le volume d’e-mails envoyés, sans suite",
    ],
  },
  {
    id: "rdc-s1",
    section: "secteur",
    prompt: "Un partenariat commercial utile repose surtout sur :",
    options: [
      "Un intérêt commun, des règles claires et un suivi",
      "Une poignée de main sans cadre",
      "Le logo le plus connu, sans offre",
      "Un contrat jamais relu",
    ],
  },
  {
    id: "rdc-s2",
    section: "secteur",
    prompt: "L’account-based, c’est :",
    options: [
      "Traiter quelques comptes stratégiques de façon ciblée",
      "Envoyer le même message à toute une base",
      "Ne jamais personnaliser",
      "Changer de client chaque semaine",
    ],
  },
  {
    id: "rdc-s3",
    section: "secteur",
    prompt: "Un canal d’acquisition, c’est par exemple :",
    options: [
      "Un moyen d’attirer ou de joindre de nouveaux clients (réseau, reco, outbound…)",
      "Un logiciel de paie",
      "Le règlement intérieur",
      "Un badge de formation",
    ],
  },
  {
    id: "rdc-s4",
    section: "secteur",
    prompt: "Aligner marketing et ventes, c’est :",
    options: [
      "Partager cibles, messages et définition d’un lead « prêt »",
      "Travailler en silo jusqu’à la fin d’année",
      "Laisser chacun son fichier Excel",
      "Supprimer le CRM",
    ],
  },
  {
    id: "rdc-m1",
    section: "metier",
    prompt: "Qualifier une opportunité, c’est :",
    options: [
      "Savoir si le compte a un besoin, un budget et un calendrier réaliste",
      "Promettre une remise avant d’écouter",
      "Ajouter le contact sans jamais le rappeler",
      "Envoyer la facture d’abord",
    ],
  },
  {
    id: "rdc-m2",
    section: "metier",
    prompt: "Cartographier les acteurs d’un compte, c’est :",
    options: [
      "Identifier qui influence, qui décide, qui bloque",
      "Noter uniquement l’adresse du siège",
      "Copier le organigramme public sans l’utiliser",
      "Parler à tout le monde le même jour sans préparation",
    ],
  },
  {
    id: "rdc-m3",
    section: "metier",
    prompt: "Une expérimentation d’acquisition utile a :",
    options: [
      "Une hypothèse, un coût, une durée et un critère de succès",
      "Un budget illimité sans mesure",
      "Un slogan changé chaque heure",
      "Aucun suivi",
    ],
  },
  {
    id: "rdc-m4",
    section: "metier",
    prompt: "Le closing, dans ce métier, c’est :",
    options: [
      "Obtenir un accord clair (signature, commande, prochain pas daté)",
      "Disparaître après le premier rendez-vous",
      "Baisser le prix sans contrepartie, toujours",
      "Attendre que le client relance tout seul",
    ],
  },
];

const RPMS: PositionnementBankItem[] = [
  {
    id: "rpms-c1",
    section: "culture",
    prompt: "Un ESSMS, c’est :",
    options: [
      "Un établissement ou service social ou médico-social",
      "Un cabinet d’expertise comptable",
      "Une agence immobilière",
      "Un service de police municipale",
    ],
  },
  {
    id: "rpms-c2",
    section: "culture",
    prompt: "Le secret professionnel dans le médico-social :",
    options: [
      "Protège les informations de la personne accompagnée, sauf exceptions prévues par la loi",
      "N’existe pas dès qu’une famille demande des nouvelles",
      "S’applique seulement aux médecins",
      "Autorise de publier le dossier sur un groupe d’équipe",
    ],
  },
  {
    id: "rpms-c3",
    section: "culture",
    prompt: "La loi du 2 janvier 2002 a surtout renforcé :",
    options: [
      "Les droits des usagers (information, participation, recours, projet)",
      "La durée légale du travail dans le commerce",
      "Les règles de la vente à domicile",
      "Le calcul du SMIC des apprentis",
    ],
  },
  {
    id: "rpms-c4",
    section: "culture",
    prompt: "Un projet personnalisé, c’est :",
    options: [
      "Le document qui formalise besoins, objectifs et moyens autour de la personne",
      "Le planning des réunions d’équipe",
      "Le contrat de travail du responsable",
      "La plaquette de communication de l’établissement",
    ],
  },
  {
    id: "rpms-s1",
    section: "secteur",
    prompt: "L’ARS (Agence régionale de santé) :",
    options: [
      "Autorise, finance en partie et contrôle une grande partie de l’offre médico-sociale",
      "Gère uniquement les collèges",
      "Remplace le conseil de vie sociale",
      "Fixe les prix des EHPAD privés sans cadre",
    ],
  },
  {
    id: "rpms-s2",
    section: "secteur",
    prompt: "Un EHPAD, c’est principalement :",
    options: [
      "Un établissement d’hébergement pour personnes âgées dépendantes",
      "Un internat pour collégiens",
      "Un service d’aide à domicile pour tout public",
      "Une crèche d’entreprise",
    ],
  },
  {
    id: "rpms-s3",
    section: "secteur",
    prompt: "Un CPOM, c’est :",
    options: [
      "Un contrat pluriannuel d’objectifs et de moyens avec les autorités",
      "Un certificat de prévention des incendies",
      "Un logiciel de planning",
      "Un badge qualité interne",
    ],
  },
  {
    id: "rpms-s4",
    section: "secteur",
    prompt: "L’évaluation de la qualité des ESSMS s’appuie notamment sur :",
    options: [
      "Le référentiel de la Haute Autorité de santé (HAS)",
      "Le code de la route",
      "Les avis Google uniquement",
      "Le chiffre d’affaires du mois",
    ],
  },
  {
    id: "rpms-m1",
    section: "metier",
    prompt: "Le responsable de petite ou moyenne structure (RPMS) pilote surtout :",
    options: [
      "L’équipe, l’organisation du service, la qualité et le budget de proximité",
      "Uniquement la communication nationale du groupe",
      "La politique fiscale de l’État",
      "Les contentieux pénaux",
    ],
  },
  {
    id: "rpms-m2",
    section: "metier",
    prompt: "Coordonner le parcours d’un usager, c’est :",
    options: [
      "Articuler les interventions autour de la personne, sans la perdre entre les services",
      "Multiplier les rendez-vous sans transmission",
      "Laisser chaque professionnel dans son coin",
      "Remplacer l’usager dans ses choix",
    ],
  },
  {
    id: "rpms-m3",
    section: "metier",
    prompt: "La RH de proximité, pour un RPMS, c’est notamment :",
    options: [
      "Planning, intégration, conditions de travail et premier niveau d’entretien",
      "Établir les bulletins de paie du groupe entier",
      "Négocier les conventions collectives nationales",
      "Gérer le contentieux prud’homal sans relais",
    ],
  },
  {
    id: "rpms-m4",
    section: "metier",
    prompt: "Accueillir les familles, dans ce métier, c’est :",
    options: [
      "Informer et écouter, dans le respect du secret professionnel et des droits de la personne",
      "Tout dire, y compris ce que la personne ne veut pas partager",
      "Refuser tout contact",
      "Remplacer le projet personnalisé par un café",
    ],
  },
];

const SAMA: PositionnementBankItem[] = [
  {
    id: "sama-c1",
    section: "culture",
    prompt: "Le secret professionnel pour un secrétaire médico-administratif :",
    options: [
      "S’applique aux dossiers, appels et échanges, comme pour le reste de l’équipe",
      "Ne concerne que les médecins",
      "Cesse dès qu’un proche appelle",
      "Autorise d’envoyer un dossier par e-mail personnel",
    ],
  },
  {
    id: "sama-c2",
    section: "culture",
    prompt: "Un dossier usager doit surtout être :",
    options: [
      "Complet, à jour, accessible aux ayants droit professionnels, et confidentiel",
      "Stocké sur une clé USB personnelle",
      "Partagé sur un groupe WhatsApp",
      "Classé par couleur selon l’humeur du jour",
    ],
  },
  {
    id: "sama-c3",
    section: "culture",
    prompt: "L’accueil d’un public fragile demande surtout :",
    options: [
      "Calme, clarté, respect du rythme de la personne et orientation juste",
      "De parler plus vite pour gagner du temps",
      "De faire remplir tous les papiers avant d’écouter",
      "De renvoyer vers Internet uniquement",
    ],
  },
  {
    id: "sama-c4",
    section: "culture",
    prompt: "La traçabilité administrative, c’est :",
    options: [
      "Savoir qui a fait quoi, quand, sur un dossier ou un rendez-vous",
      "Imprimer tous les e-mails « au cas où » sans classer",
      "Ne jamais dater un document",
      "Changer les noms de fichiers chaque semaine",
    ],
  },
  {
    id: "sama-s1",
    section: "secteur",
    prompt: "Un prescripteur, dans le médico-social, c’est souvent :",
    options: [
      "Un professionnel ou un service qui oriente la personne vers la structure",
      "Un fournisseur de fournitures de bureau",
      "Un actionnaire",
      "Un usager déjà accompagné depuis dix ans",
    ],
  },
  {
    id: "sama-s2",
    section: "secteur",
    prompt: "Les logiciels métier du secrétariat médico-social servent surtout à :",
    options: [
      "Gérer rendez-vous, dossiers, courriers et parfois la facturation",
      "Remplacer l’accueil physique",
      "Publier sur les réseaux sociaux",
      "Calculer le SMIC",
    ],
  },
  {
    id: "sama-s3",
    section: "secteur",
    prompt: "Orienter un usager, c’est :",
    options: [
      "L’aider à trouver le bon interlocuteur ou le bon service, sans le laisser seul",
      "Lui donner un numéro au hasard",
      "Fermer l’accueil s’il hésite",
      "Lui demander de revenir le mois suivant sans explication",
    ],
  },
  {
    id: "sama-s4",
    section: "secteur",
    prompt: "La facturation d’un service médico-social :",
    options: [
      "Suit des règles précises (financeurs, forfaits, pièces) — ce n’est pas une caisse de magasin",
      "Se fait toujours en espèces à l’accueil",
      "N’existe jamais",
      "Est identique à celle d’un restaurant",
    ],
  },
  {
    id: "sama-m1",
    section: "metier",
    prompt: "Le premier rôle d’un SAMA, c’est :",
    options: [
      "Accueillir, orienter, tenir les dossiers et coordonner les agendas",
      "Décider seul du projet de soin",
      "Manager toute l’équipe soignante",
      "Signer les CPOM",
    ],
  },
  {
    id: "sama-m2",
    section: "metier",
    prompt: "Gérer un planning d’accueil, c’est :",
    options: [
      "Éviter les doubles rendez-vous et laisser des temps pour l’imprévu",
      "Remplir toutes les plages sans pause",
      "Laisser chacun se présenter sans créneau",
      "Noter les rendez-vous seulement de mémoire",
    ],
  },
  {
    id: "sama-m3",
    section: "metier",
    prompt: "Un accueil téléphonique professionnel :",
    options: [
      "S’identifie, écoute, reformule, oriente ou rappelle",
      "Décroche sans se nommer et transférère au hasard",
      "Laisse sonner pour décourager",
      "Donne des informations du dossier à n’importe qui",
    ],
  },
  {
    id: "sama-m4",
    section: "metier",
    prompt: "La gestion documentaire, c’est :",
    options: [
      "Classer, nommer, archiver et retrouver un document sans le perdre",
      "Tout laisser dans la boîte mail",
      "Imprimer en triple « au cas où » sans plan",
      "Supprimer les pièces dès qu’elles sont lues",
    ],
  },
];

export const POSITIONNEMENT_BANK: Record<PositionnementTitre, PositionnementBankItem[]> = {
  ntc: NTC,
  mem: MEM,
  rem: REM,
  rdc: RDC,
  rpms: RPMS,
  sama: SAMA,
};
