import type { NavEntryConfig, SidebarSpaceConfig } from "@/lib/nav/types";

export const ENTREPRISE_NAV_STORAGE_COLLAPSED = "byound.app-sidebar.collapsed.entreprise";
export const ENTREPRISE_NAV_STORAGE_THEMES = "byound.app-sidebar.themes.entreprise";

const FULL_ENTRIES: NavEntryConfig[] = [
  {
    type: "link",
    id: "home",
    label: "Tableau de bord",
    href: "/dashboard/entreprise",
    icon: "layout-dashboard",
    match: "exact",
  },
  {
    type: "theme",
    theme: {
      id: "equipe",
      label: "Équipe",
      icon: "users",
      items: [
        { id: "teams", label: "Mes équipes", href: "/dashboard/entreprise/salaries", countKey: "teamSize" },
        { id: "metiers", label: "Métiers", href: "/dashboard/entreprise/metiers" },
        {
          id: "besoins",
          label: "Besoins en compétences",
          href: "/dashboard/entreprise/besoins-competences",
        },
        { id: "analyse", label: "Analyse d’équipe", href: "/dashboard/entreprise/equipe-insight" },
        { id: "pulse", label: "Pulse · climat", href: "/dashboard/entreprise/pulse" },
      ],
    },
  },
  {
    type: "theme",
    theme: {
      id: "recrutement",
      label: "Recrutement",
      icon: "briefcase",
      items: [
        { id: "offres", label: "Mes offres", href: "/dashboard/entreprise/offres", countKey: "openJobs" },
        { id: "recruter-alternant", label: "Recruter un alternant", href: "/recruter-un-alternant" },
      ],
    },
  },
  {
    type: "theme",
    theme: {
      id: "avec-byound",
      label: "Avec Byound",
      icon: "sparkles",
      items: [
        { id: "catalogue", label: "Catalogue Byound", href: "/dashboard/entreprise/formations/demander" },
        {
          id: "demander-surmesure",
          label: "Créer et demander",
          href: "/dashboard/entreprise/formations/demander-surmesure",
          accent: "create",
        },
        {
          id: "suivi",
          label: "Suivi des formations",
          href: "/dashboard/entreprise/formations/suivi",
        },
        {
          id: "pilotage",
          label: "Pilotage",
          href: "/dashboard/entreprise/pilotage",
        },
        {
          id: "propositions",
          label: "Propositions",
          href: "/dashboard/entreprise/formations/propositions",
          countKey: "pendingProposals",
        },
        {
          id: "documents",
          label: "Devis et factures",
          href: "/dashboard/entreprise/formations/documents",
          countKey: "docsUrgent",
        },
      ],
    },
  },
  {
    type: "theme",
    theme: {
      id: "mes-formations",
      label: "Mes formations",
      icon: "book-open",
      items: [
        {
          id: "creer",
          label: "Créer une formation",
          href: "/dashboard/entreprise/formations/creer",
          accent: "create",
        },
        {
          id: "catalogue-online",
          label: "Byound Online",
          href: "/dashboard/entreprise/formations/catalogue",
        },
        { id: "gerer", label: "Gérer mes formations", href: "/dashboard/entreprise/formations/gerer" },
        { id: "parcours", label: "Parcours", href: "/dashboard/entreprise/formations/parcours" },
      ],
    },
  },
  {
    type: "theme",
    theme: {
      id: "resultats",
      label: "Résultats",
      icon: "chart",
      items: [
        { id: "stats", label: "Statistiques", href: "/dashboard/entreprise/statistiques" },
        { id: "badges", label: "Badges", href: "/dashboard/entreprise/badges/delivrer" },
      ],
    },
  },
];

const FORMATION_ONLY_ENTRIES: NavEntryConfig[] = [
  {
    type: "theme",
    theme: {
      id: "avec-byound",
      label: "Avec Byound",
      icon: "sparkles",
      items: [
        {
          id: "catalogue",
          label: "Catalogue Byound",
          href: "/dashboard/entreprise/formations/demander",
        },
        {
          id: "demander-surmesure",
          label: "Créer et demander",
          href: "/dashboard/entreprise/formations/demander-surmesure",
          accent: "create",
        },
        {
          id: "suivi",
          label: "Suivi des formations",
          href: "/dashboard/entreprise/formations/suivi",
        },
        {
          id: "pilotage",
          label: "Pilotage",
          href: "/dashboard/entreprise/pilotage",
        },
        {
          id: "propositions",
          label: "Propositions",
          href: "/dashboard/entreprise/formations/propositions",
          countKey: "pendingProposals",
        },
        {
          id: "documents",
          label: "Devis et factures",
          href: "/dashboard/entreprise/formations/documents",
          countKey: "docsUrgent",
        },
      ],
    },
  },
  {
    type: "theme",
    theme: {
      id: "equipe",
      label: "Équipe",
      icon: "users",
      items: [{ id: "teams", label: "Collaborateurs", href: "/dashboard/entreprise/salaries", countKey: "teamSize" }],
    },
  },
];

export function entrepriseProfileLinks(
  formationOnly: boolean,
  options?: { saasLocked?: boolean },
) {
  const links = [
    { label: "Mon compte", href: "/dashboard/entreprise/compte" },
    { label: "Messages", href: "/dashboard/entreprise/messages" },
    ...(!formationOnly || options?.saasLocked
      ? [{ label: "Tarifs", href: "/dashboard/entreprise/abonnement" }]
      : []),
    { label: "Aide", href: "/dashboard/entreprise/aide" },
    { label: "Réclamation", href: "/dashboard/entreprise/reclamation" },
    { label: "Paramètres", href: "/dashboard/entreprise/parametres" },
  ];
  return links;
}

const SAAS_UNLOCKED_EQUIPE_ITEM_IDS = new Set(["teams"]);
const SAAS_TRIAL_EQUIPE_ITEM_IDS = new Set(["metiers", "besoins"]);

export function buildEntrepriseNav(input: {
  formationOnly: boolean;
  saasLocked?: boolean;
  saasModules?: { rh?: boolean; learning?: boolean; recruitment?: boolean };
  trialWindowOpen?: boolean;
  hasApprentices?: boolean;
  tutors?: Array<{ id: string; firstName: string; lastName: string }>;
  pulseEnabled?: boolean;
}): SidebarSpaceConfig {
  const source = input.formationOnly ? FORMATION_ONLY_ENTRIES : FULL_ENTRIES;
  const entries: NavEntryConfig[] = source.map((entry) =>
    entry.type === "theme"
      ? { type: "theme", theme: { ...entry.theme, items: [...entry.theme.items] } }
      : { ...entry },
  );
  if (!input.pulseEnabled) {
    for (const entry of entries) {
      if (entry.type !== "theme" || entry.theme.id !== "equipe") continue;
      entry.theme.items = entry.theme.items.filter((item) => item.id !== "pulse");
    }
  }
  if (!input.formationOnly && input.hasApprentices) {
    const tutorItems =
      input.tutors && input.tutors.length > 0
        ? input.tutors.map((tutor) => ({
            id: `tutor-${tutor.id}`,
            label: `${tutor.firstName} ${tutor.lastName}`.trim() || "Tuteur",
            href: `/dashboard/entreprise/tuteurs/${tutor.id}`,
          }))
        : [{ id: "tuteurs", label: "Espaces tuteurs", href: "/dashboard/entreprise/tuteurs" }];
    entries.splice(2, 0, {
      type: "theme",
      theme: {
        id: "alternance",
        label: "Alternance",
        icon: "graduation-cap",
        items: tutorItems,
        lock: Boolean(input.saasLocked),
      },
    });
  }
  const modules = input.saasModules;
  const lockRh = input.saasLocked && modules?.rh !== true;
  const lockLearning = input.saasLocked && modules?.learning !== true;
  const lockRecruitment = input.saasLocked && modules?.recruitment !== true;
  const unlockedEquipeIds = new Set([
    ...SAAS_UNLOCKED_EQUIPE_ITEM_IDS,
    ...(input.trialWindowOpen || modules?.rh === true ? SAAS_TRIAL_EQUIPE_ITEM_IDS : []),
  ]);
  if (input.saasLocked) {
    for (const entry of entries) {
      if (entry.type !== "theme") continue;
      if (entry.theme.id === "equipe" && lockRh) {
        entry.theme.items = entry.theme.items.map((item) =>
          unlockedEquipeIds.has(item.id) ? item : { ...item, lock: true },
        );
        continue;
      }
      if (entry.theme.id === "resultats" && lockRh) {
        entry.theme.lock = true;
        entry.theme.items = entry.theme.items.map((item) => ({ ...item, lock: true }));
        continue;
      }
      if (entry.theme.id === "alternance" && lockRh) {
        entry.theme.lock = true;
        entry.theme.items = entry.theme.items.map((item) => ({ ...item, lock: true }));
        continue;
      }
      if (entry.theme.id === "mes-formations" && lockLearning) {
        entry.theme.lock = true;
        entry.theme.items = entry.theme.items.map((item) => ({ ...item, lock: true }));
        continue;
      }
      if (entry.theme.id === "recrutement" && lockRecruitment) {
        entry.theme.lock = true;
        entry.theme.items = entry.theme.items.map((item) => ({ ...item, lock: true }));
      }
    }
  }

  return {
    space: "entreprise",
    searchPlaceholder: "Rechercher…",
    requestCta: {
      title: "Besoin d’une formation sur mesure ?",
      linkLabel: "Faire une demande →",
      href: "/dashboard/entreprise/formations/demander",
    },
    profileLinks: entrepriseProfileLinks(input.formationOnly, { saasLocked: input.saasLocked }),
    entries,
  };
}

export function entrepriseRoleLabel(role?: string | null, roleType?: string | null) {
  const value = String(roleType || role || "").toLowerCase();
  if (value === "manager") return "Manager";
  if (value === "admin_hr" || value === "rh") return "RH";
  if (value === "entreprise" || value === "admin") return "Administrateur";
  return "Administrateur";
}
