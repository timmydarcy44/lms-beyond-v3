export type ControlNavCounts = {
  pipelineLate: number;
  admissionsReview: number;
  cfaProspectsNew: number;
  expertsPending: number;
  opcoToFile: number;
  incomingDemandes: number;
  incomingSurmesure: number;
};

export type ControlNavTone = "late" | "queue";

export type ControlNavItem = {
  id: string;
  label: string;
  href?: string;
  soon?: boolean;
  /** Force un chargement plein page (sortie du layout /super). */
  hardNav?: boolean;
  countKey?: keyof ControlNavCounts;
  countTone?: ControlNavTone;
  match: (pathname: string, role: string | null) => boolean;
};

export type ControlNavSection = {
  id: "business" | "cfa" | "particulier" | "care" | "formation" | "experts" | "marketing" | "coffre" | "pilotage" | "handicap";
  label: string;
  dot: string;
  labelColor?: string;
  items: ControlNavItem[];
};

const exact = (href: string) => (pathname: string) => pathname === href;
const under = (href: string) => (pathname: string) => pathname === href || pathname.startsWith(`${href}/`);

export const CONTROL_NAV_SECTIONS: ControlNavSection[] = [
  {
    id: "business",
    label: "Business",
    dot: "#8B7BFF",
    items: [
      {
        id: "pipeline",
        label: "Pipeline B2B",
        href: "/super/crm/pipeline",
        countKey: "pipelineLate",
        countTone: "late",
        match: (pathname, role) => {
          if (role === "btoc") return false;
          return (
            pathname === "/super/crm/pipeline" ||
            pathname.startsWith("/super/crm/pipeline-btob") ||
            (pathname.startsWith("/super/crm/pipeline") &&
              !pathname.startsWith("/super/crm/pipeline/prescripteurs"))
          );
        },
      },
      {
        id: "demandes",
        label: "Demandes de formation",
        href: "/super/crm/demandes",
        match: (pathname) => pathname === "/super/crm/demandes" || pathname.startsWith("/super/crm/demandes?"),
        countKey: "incomingDemandes",
        countTone: "queue",
      },
      {
        id: "demandes-surmesure",
        label: "Demandes sur-mesure",
        href: "/super/crm/demandes-surmesure",
        match: under("/super/crm/demandes-surmesure"),
        countKey: "incomingSurmesure",
        countTone: "queue",
      },
      {
        id: "programmation",
        label: "Programmation",
        href: "/super/crm/programmation",
        match: under("/super/crm/programmation"),
      },
      {
        id: "comptes",
        label: "Comptes clients",
        href: "/super/organisations",
        match: under("/super/organisations"),
      },
    ],
  },
  {
    id: "cfa",
    label: "CFA",
    dot: "#CE0058",
    items: [
      {
        id: "futurs-candidats",
        label: "Futurs candidats",
        href: "/super/crm/cfa/prospects",
        countKey: "cfaProspectsNew",
        countTone: "queue",
        match: under("/super/crm/cfa/prospects"),
      },
      {
        id: "admissions",
        label: "Admissions",
        href: "/super/crm/cfa",
        countKey: "admissionsReview",
        countTone: "queue",
        match: (pathname) =>
          pathname === "/super/crm/cfa" ||
          pathname.startsWith("/super/crm/cfa/apprenants") ||
          pathname.startsWith("/super/crm/cfa/demandes"),
      },
      {
        id: "pages-cursus",
        label: "Pages cursus",
        href: "/super/formations-byound",
        match: under("/super/formations-byound"),
      },
      {
        id: "skills-review",
        label: "Compétences à classer",
        href: "/super/competences-a-classer",
        match: under("/super/competences-a-classer"),
      },
      {
        id: "skills-proofs",
        label: "Preuves compétences",
        href: "/super/competences-preuves",
        match: under("/super/competences-preuves"),
      },
      {
        id: "prospect-entreprise",
        label: "Prospect entreprise",
        href: "/super/crm/cfa/entreprises",
        match: (pathname) =>
          pathname.startsWith("/super/crm/cfa/entreprises") &&
          !pathname.startsWith("/super/crm/cfa/entreprises-accueil"),
      },
      {
        id: "accueil",
        label: "Entreprises d'accueil",
        href: "/super/crm/cfa/entreprises-accueil",
        match: (pathname) =>
          pathname.startsWith("/super/crm/cfa/entreprises-accueil") ||
          pathname.startsWith("/super/cfa/entreprises"),
      },
      {
        id: "apprentis",
        label: "Apprentis",
        href: "/super/crm/cfa/admis",
        match: under("/super/crm/cfa/admis"),
      },
      { id: "contrats", label: "Contrats", soon: true, match: () => false },
      {
        id: "tuteurs",
        label: "Tuteurs",
        href: "/super/crm/cfa/tuteurs",
        match: under("/super/crm/cfa/tuteurs"),
      },
      { id: "livrets", label: "Livrets et émargements", soon: true, match: () => false },
    ],
  },
  {
    id: "particulier",
    label: "Particulier",
    dot: "#F2CF6B",
    items: [
      {
        id: "nouvelle-inscription",
        label: "Nouvelle inscription",
        href: "/super/utilisateurs/new?audience=btoc",
        match: (pathname) => pathname === "/super/utilisateurs/new",
      },
      {
        id: "demande-renseignements",
        label: "Demande de renseignements",
        href: "/super/crm/pipeline?type=btoc",
        match: (pathname, role) =>
          pathname === "/super/crm/pipeline" && role === "btoc",
      },
      {
        id: "clients-btoc",
        label: "Clients online",
        href: "/super/utilisateurs?role=btoc",
        match: (pathname, role) =>
          pathname === "/super/utilisateurs" && (role === "btoc" || role === "online"),
      },
      {
        id: "formations-online",
        label: "Formations online",
        href: "/super/formations-online",
        match: under("/super/formations-online"),
      },
    ],
  },
  {
    id: "care",
    label: "Care",
    dot: "#5EDCC3",
    items: [
      {
        id: "care-praticiens",
        label: "Praticiens",
        href: "/super/care/praticiens",
        match: under("/super/care/praticiens"),
      },
      {
        id: "care-formations",
        label: "Formations",
        href: "/super/care/formations",
        match: under("/super/care/formations"),
      },
      {
        id: "care-prospects",
        label: "Prospects",
        href: "/super/care/prospects",
        match: under("/super/care/prospects"),
      },
      {
        id: "care-coach",
        label: "Coach",
        href: "/super/care/coach",
        match: under("/super/care/coach"),
      },
    ],
  },
  {
    id: "formation",
    label: "Formation",
    dot: "#8DB8FF",
    items: [
      {
        id: "catalogue",
        label: "Catalogue",
        href: "/super/formations",
        match: (pathname) => pathname === "/super/formations" || pathname.startsWith("/super/formations/"),
      },
      {
        id: "lms",
        label: "LMS",
        href: "/super/lms/formations",
        match: (pathname) => pathname === "/super/lms/formations" || pathname.startsWith("/super/lms/formations/"),
      },
      {
        id: "cursus",
        label: "Cursus LMS",
        href: "/super/crm/cfa/cursus",
        match: under("/super/crm/cfa/cursus"),
      },
      {
        id: "admission-questions",
        label: "Questions candidature",
        href: "/super/admissions/questions",
        match: under("/super/admissions/questions"),
      },
      {
        id: "badges",
        label: "Open Badges",
        href: "/super/open-badges/badgeclasses",
        match: under("/super/open-badges"),
      },
      {
        id: "tests",
        label: "Tests",
        href: "/super/studio/tests",
        match: under("/super/studio/tests"),
      },
    ],
  },
  {
    id: "experts",
    label: "Formateurs / Experts",
    dot: "#C4BAFF",
    items: [
      {
        id: "experts-annuaire",
        label: "Annuaire",
        href: "/super/experts",
        countKey: "expertsPending",
        countTone: "queue",
        match: (pathname) =>
          pathname === "/super/experts" ||
          (pathname.startsWith("/super/experts/") && !pathname.startsWith("/super/experts/appartenances")),
      },
      {
        id: "experts-poles",
        label: "Appartenances",
        href: "/super/experts/appartenances",
        match: under("/super/experts/appartenances"),
      },
    ],
  },
  {
    id: "marketing",
    label: "Marketing",
    dot: "#8B7BFF",
    items: [
      { id: "seo", label: "SEO", href: "/super/seo", match: under("/super/seo") },
      { id: "stats", label: "Statistiques", href: "/super/statistiques", match: exact("/super/statistiques") },
    ],
  },
  {
    id: "coffre",
    label: "Coffre admin",
    dot: "#9AA3BD",
    items: [
      { id: "qualiopi", label: "Qualiopi", href: "/super/crm/qualiopi", match: exact("/super/crm/qualiopi") },
      { id: "bpf", label: "BPF", href: "/super/qualite/bpf", match: under("/super/qualite/bpf") },
      { id: "veilles", label: "Veille", href: "/super/crm/qualiopi/veilles", match: under("/super/crm/qualiopi/veilles") },
      {
        id: "qualiopi-qualite",
        label: "Qualité",
        href: "/super/crm/qualiopi/qualite",
        match: under("/super/crm/qualiopi/qualite"),
      },
      {
        id: "qualiopi-process",
        label: "Procédure",
        href: "/super/crm/qualiopi/process",
        match: under("/super/crm/qualiopi/process"),
      },
      {
        id: "qualiopi-pilote",
        label: "Pilote",
        href: "/super/crm/qualiopi/pilote",
        match: under("/super/crm/qualiopi/pilote"),
      },
      { id: "validateurs", label: "Validateur", href: "/super/crm/validators", match: under("/super/crm/validators") },
      {
        id: "unlinked-docs",
        label: "Doc à rattacher",
        href: "/super/facturation/a-rattacher",
        match: under("/super/facturation"),
      },
    ],
  },
  {
    id: "pilotage",
    label: "Pilotage",
    dot: "#6C7593",
    items: [
      {
        id: "gestionnaires",
        label: "Gestionnaires de compte",
        href: "/super/gestionnaires",
        match: under("/super/gestionnaires"),
      },
      {
        id: "prescripteurs",
        label: "Prescripteurs",
        href: "/super/crm/pipeline/prescripteurs",
        match: under("/super/crm/pipeline/prescripteurs"),
      },
      {
        id: "contacts",
        label: "Contacts",
        href: "/super/utilisateurs",
        match: (pathname, role) => pathname === "/super/utilisateurs" && !role,
      },
      {
        id: "revenus",
        label: "Revenus",
        href: "/super/revenus",
        match: (pathname) =>
          pathname === "/super/chiffre-affaires" ||
          pathname.startsWith("/super/business-plan") ||
          pathname.startsWith("/super/revenus"),
      },
      { id: "emails", label: "E-mails", href: "/super/crm/emails", match: under("/super/crm/emails") },
    ],
  },
  {
    id: "handicap",
    label: "Espace handicap",
    dot: "#C81E5C",
    labelColor: "#C81E5C",
    items: [
      {
        id: "handicap-espace",
        label: "Espace handicap",
        href: "/handicap",
        hardNav: true,
        match: (pathname) =>
          pathname === "/handicap" ||
          pathname.startsWith("/handicap/") ||
          pathname.startsWith("/super/crm/qualiopi/handicap"),
      },
    ],
  },
];

export const CONTROL_CREATE_LINKS = [
  { label: "Prospect", href: "/super/crm/pipeline?creer=1" },
  { label: "Entreprise", href: "/super/organisations/new" },
  { label: "Apprenant", href: "/super/utilisateurs/new" },
  { label: "Formation", href: "/super/lms/formations/new" },
  { label: "Open Badge", href: "/super/open-badges/badgeclasses/new" },
  { label: "Expert", href: "/super/experts?ajouter=1" },
] as const;
