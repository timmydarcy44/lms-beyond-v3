import type {
  NavEntryConfig,
  NavItemConfig,
  NavLinkEntry,
  NavThemeEntry,
  SidebarSpaceConfig,
} from "@/lib/nav/types";

export const SUPER_NAV_STORAGE_COLLAPSED = "byound.app-sidebar.collapsed.super";

function item(
  id: string,
  label: string,
  href: string,
  extra: Partial<NavItemConfig> = {},
): NavItemConfig {
  return { id, label, href, match: extra.match ?? "prefix", ...extra };
}

export function buildSuperNav(input: { showHandicap: boolean; showCare: boolean }): SidebarSpaceConfig {
  const business: NavItemConfig[] = [
    item("entreprises", "Entreprises", "/super/entreprises"),
    item("pipeline", "Pipeline B2B", "/super/crm/pipeline", {
      countKey: "pipelineLate",
      query: { param: "type", absent: true },
      excludePrefix: ["/super/crm/pipeline/prescripteurs"],
    }),
    item("demandes", "Demandes de formation", "/super/crm/demandes", { countKey: "incomingDemandes" }),
    item("demandes-surmesure", "Demandes sur-mesure", "/super/crm/demandes-surmesure", {
      countKey: "incomingSurmesure",
    }),
    item("devis", "Devis et factures", "/super/facturation/a-rattacher"),
    item("programmation", "Programmation", "/super/crm/programmation"),
  ];

  const school: NavItemConfig[] = [
    item("futurs-candidats", "Futurs candidats", "/super/crm/cfa/prospects", { countKey: "cfaProspectsNew" }),
    item("admissions", "Admissions", "/super/crm/cfa", {
      countKey: "admissionsReview",
      match: "exact",
      alsoPrefix: ["/super/crm/cfa/apprenants", "/super/crm/cfa/demandes"],
    }),
    item("pages-cursus", "Pages cursus", "/super/formations-byound"),
    item("skills-review", "Compétences à classer", "/super/competences-a-classer"),
    item("skills-proofs", "Preuves compétences", "/super/competences-preuves"),
    item("prospect-entreprise", "Prospect entreprise", "/super/crm/cfa/entreprises", {
      excludePrefix: ["/super/crm/cfa/entreprises-accueil"],
    }),
    item("accueil", "Entreprises d'accueil", "/super/crm/cfa/entreprises-accueil"),
    item("apprentis", "Apprentis", "/super/crm/cfa/admis"),
    item("contrats", "Contrats", "/super/crm/cfa/contrats", { soon: true }),
    item("tuteurs", "Tuteurs", "/super/crm/cfa/tuteurs"),
    item("livrets", "Livrets et émargements", "/super/crm/cfa/livrets", { soon: true }),
  ];

  const particuliers: NavItemConfig[] = [
    item("nouvelle-inscription", "Nouvelle inscription", "/super/utilisateurs/new", {
      match: "exact",
    }),
    item("demande-renseignements", "Demande de renseignements", "/super/crm/pipeline?type=btoc", {
      query: { param: "type", in: ["btoc"] },
    }),
    item("clients-btoc", "Clients online", "/super/utilisateurs?role=btoc", {
      match: "exact",
      query: { param: "role", in: ["btoc", "online"] },
    }),
    item("formations-online", "Formations online", "/super/formations-online"),
  ];

  const care: NavItemConfig[] = [
    item("care-praticiens", "Praticiens", "/super/care/praticiens"),
    item("care-formations", "Formations", "/super/care/formations"),
    item("care-prospects", "Prospects", "/super/care/prospects"),
    item("care-coach", "Coach", "/super/care/coach"),
  ];

  const formation: NavItemConfig[] = [
    item("catalogue", "Catalogue", "/super/formations", { match: "prefix" }),
    item("lms", "LMS", "/super/lms/formations"),
    item("creer-module", "Créer un module", "/super/modules", {
      accent: "create",
    }),
    item("cursus", "Cursus LMS", "/super/crm/cfa/cursus"),
    item("admission-questions", "Questions candidature", "/super/admissions/questions"),
    item("badges", "Open Badges", "/super/open-badges/badgeclasses", {
      alsoPrefix: ["/super/open-badges"],
    }),
    item("tests", "Tests", "/super/studio/tests"),
  ];

  const experts: NavItemConfig[] = [
    item("experts-annuaire", "Annuaire", "/super/experts", {
      countKey: "expertsPending",
      match: "prefix",
      excludePrefix: ["/super/experts/appartenances"],
    }),
    item("experts-poles", "Appartenances", "/super/experts/appartenances"),
  ];

  const marketing: NavItemConfig[] = [
    item("seo", "SEO", "/super/seo"),
    item("stats", "Statistiques", "/super/statistiques", { match: "exact" }),
  ];

  const coffre: NavItemConfig[] = [
    item("qualiopi", "Qualiopi", "/super/crm/qualiopi", { match: "exact" }),
    item("bpf", "BPF", "/super/qualite/bpf"),
    item("veilles", "Veille", "/super/crm/qualiopi/veilles"),
    item("qualiopi-qualite", "Qualité", "/super/crm/qualiopi/qualite"),
    item("qualiopi-process", "Procédure", "/super/crm/qualiopi/process"),
    item("qualiopi-pilote", "Pilote", "/super/crm/qualiopi/pilote"),
    item("validateurs", "Validateur", "/super/crm/validators"),
    item("unlinked-docs", "Doc à rattacher", "/super/facturation/a-rattacher"),
  ];

  const activities: NavThemeEntry[] = [
    { type: "theme", theme: { id: "business", label: "Business", dot: "#6E5BFF", items: business } },
    { type: "theme", theme: { id: "cfa", label: "School · CFA", dot: "#FF5D7A", items: school } },
    { type: "theme", theme: { id: "particulier", label: "Particuliers", dot: "#F2CF6B", items: particuliers } },
  ];
  if (input.showCare) {
    activities.push({ type: "theme", theme: { id: "care", label: "Care", dot: "#5EDCC3", items: care } });
  }
  activities.push({
    type: "theme",
    theme: { id: "formation", label: "Formation", dot: "#8DB8FF", items: formation },
  });

  const adminChildren: Array<NavLinkEntry | NavThemeEntry> = [
    { type: "theme", theme: { id: "coffre", label: "Coffre admin", icon: "vault", items: coffre } },
  ];
  if (input.showHandicap) {
    adminChildren.push({
      type: "link",
      id: "handicap",
      label: "Espace handicap",
      href: "/handicap",
      icon: "lock",
      match: "prefix",
      hardNav: true,
      alsoPrefix: ["/super/crm/qualiopi/handicap"],
    });
  }

  const entries: NavEntryConfig[] = [
    {
      type: "link",
      id: "home",
      label: "Accueil",
      href: "/super",
      icon: "layout-dashboard",
      match: "exact",
    },
    { type: "spacer", id: "after-home", className: "h-4 shrink-0" },
    {
      type: "link",
      id: "agenda",
      label: "Agenda",
      href: "/super/agenda",
      icon: "calendar",
      match: "prefix",
      countKey: "agendaLate",
    },
    { type: "spacer", id: "after-agenda", className: "h-4 shrink-0" },
    {
      type: "link",
      id: "comptes",
      label: "Comptes clients",
      href: "/super/organisations",
      icon: "building",
      match: "prefix",
    },
    { type: "spacer", id: "after-pins", className: "h-3 shrink-0" },
    {
      type: "group",
      id: "activites",
      title: "Activités",
      defaultOpen: true,
      children: activities,
    },
    {
      type: "group",
      id: "relations",
      title: "Relations",
      defaultOpen: true,
      children: [
        {
          type: "link",
          id: "contacts",
          label: "Contacts",
          href: "/super/utilisateurs",
          icon: "users",
          match: "exact",
          query: { param: "role", absent: true },
        },
        {
          type: "link",
          id: "prescripteurs",
          label: "Prescripteurs",
          href: "/super/crm/pipeline/prescripteurs",
          icon: "users",
          match: "prefix",
        },
        {
          type: "link",
          id: "gestionnaires",
          label: "Gestionnaires de compte",
          href: "/super/gestionnaires",
          icon: "users",
          match: "prefix",
        },
        {
          type: "theme",
          theme: { id: "experts", label: "Formateurs / Experts", icon: "users", items: experts },
        },
      ],
    },
    {
      type: "group",
      id: "pilotage",
      title: "Pilotage",
      defaultOpen: true,
      children: [
        {
          type: "link",
          id: "revenus",
          label: "Revenus",
          href: "/super/revenus",
          icon: "chart",
          match: "prefix",
          alsoPrefix: ["/super/chiffre-affaires", "/super/business-plan"],
        },
        {
          type: "link",
          id: "qualiopi-pilotage",
          label: "Qualité Qualiopi",
          href: "/super/crm/qualiopi",
          icon: "file",
          match: "exact",
        },
        { type: "theme", theme: { id: "marketing", label: "Marketing", icon: "sparkles", items: marketing } },
        {
          type: "link",
          id: "emails",
          label: "E-mails",
          href: "/super/crm/emails",
          icon: "mail",
          match: "prefix",
          countKey: "emailsUnread",
        },
      ],
    },
    {
      type: "group",
      id: "admin",
      title: "Admin",
      defaultOpen: true,
      children: adminChildren,
    },
  ];

  return {
    space: "super",
    searchPlaceholder: "Rechercher une entreprise, un nom…",
    commandPlaceholder: "Entreprise, nom, apprenant, prescripteur…",
    header: { variant: "control", title: "Byound Control", subtitle: "Super admin" },
    profileLinks: [
      { label: "Mon compte", href: "/super/parametres" },
      { label: "Paramètres", href: "/super/parametres" },
    ],
    commandActions: [
      { id: "action-rdv", label: "Créer un rendez-vous", href: "/super/agenda", shortcut: "⌘R" },
      {
        id: "action-prop",
        label: "Nouvelle proposition sur-mesure",
        href: "/super/crm/pipeline?creer=1",
        shortcut: "⌘N",
      },
    ],
    entries,
  };
}
