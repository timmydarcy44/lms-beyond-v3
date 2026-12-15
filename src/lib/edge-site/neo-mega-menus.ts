import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";

/** Lien sans page dédiée. Ne pas le remplacer par une URL inventée. */
export const MISSING_ROUTE = "#";

export type NeoPill = {
  label: string;
  href?: string;
  featured?: boolean;
};

export type NeoGroup = {
  label: string;
  href: string;
  pills: NeoPill[];
};

export type NeoStep = {
  label: string;
  featured?: boolean;
};

export type NeoTile = {
  id: string;
  tone: "navy" | "violet";
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  cta?: string;
  pills?: NeoPill[];
  groups?: NeoGroup[];
  bars?: { label: string; width: string }[];
  steps?: NeoStep[];
  progress?: { value: string; caption: string; width: string };
  medals?: Array<"award" | "shield" | "plus">;
  medalNote?: string;
};

export type NeoTextLink = {
  title: string;
  subtitle: string;
  href: string;
};

export type NeoTextSection = {
  title: string;
  links: NeoTextLink[];
};

export type NeoBarAction = {
  label: string;
  href: string;
  variant: "primary" | "secondary";
};

export type NeoMegaMenuConfig = {
  id: "ecole" | "entreprises" | "particuliers" | "plateforme";
  label: string;
  /** Si défini, le label du nav est un lien (hover ouvre toujours le mega). */
  href?: string;
  tiles: [NeoTile, NeoTile];
  side: NeoTextSection[];
  bar: {
    note?: string;
    textLink?: { label: string; href: string };
    actions: NeoBarAction[];
  };
};

export function getNeoMegaMenus(routes: EdgeMarketingRoutes): NeoMegaMenuConfig[] {
  const school: NeoMegaMenuConfig = {
    id: "ecole",
    label: "École",
    href: routes.ecole,
    tiles: [
      {
        id: "bachelor",
        tone: "navy",
        eyebrow: "Après le bac",
        title: "Bac+2 en 1 an après le bac",
        groups: [
          {
            label: "Business et sales",
            href: routes.ecole,
            pills: [
              { label: "Product Builder", href: routes.ecoleNtcProductBuilder },
              { label: "AI Business", href: routes.ecoleNtcAiBusiness },
              { label: "Business Sport", href: routes.ecoleNtcBusinessSport },
              { label: "Real Estate", href: routes.ecoleNtcRealEstate },
            ],
          },
          {
            label: "Retail et luxury",
            href: routes.ecoleMemRetailExperience,
            pills: [
              { label: "Retail Experience", href: routes.ecoleMemRetailExperience },
              { label: "Merchandising", href: routes.ecoleMemMerchandising },
              { label: "Luxury & Premium", href: routes.ecoleMemLuxuryPremium },
              { label: "Sport Retail", href: routes.ecoleMemSportRetail },
            ],
          },
          {
            label: "Médico-social",
            href: routes.ecoleRpmsPilotageMedicoSocial,
            pills: [
              { label: "Pilotage médico-social", href: routes.ecoleRpmsPilotageMedicoSocial },
              { label: "Secrétariat médico-social", href: routes.ecoleSamaSecretariatMedicoSocial },
            ],
          },
        ],
      },
      {
        id: "poursuite",
        tone: "violet",
        eyebrow: "Après un BTS ou équivalent",
        title: "Poursuite d'études",
        groups: [
          {
            label: "Management",
            href: routes.formationsMastere,
            pills: [
              { label: "AI Management", href: routes.ecoleRemAiManagement },
              { label: "Business Performance", href: routes.ecoleRemBusinessPerformance },
              { label: "Transition & Innovation", href: routes.ecoleRemTransitionInnovation },
            ],
          },
          {
            label: "Business Development",
            href: routes.formationsMastere,
            pills: [
              { label: "Growth & Acquisition", href: routes.ecoleRdcGrowthAcquisition },
              { label: "Entrepreneurship", href: routes.ecoleRdcEntrepreneurship },
              { label: "International Business", href: routes.ecoleRdcInternationalBusiness },
              { label: "Strategic Partnerships", href: routes.ecoleRdcStrategicPartnerships },
            ],
          },
        ],
      },
    ],
    side: [
      {
        title: "Candidater",
        links: [
          { title: "Déposer ma candidature", subtitle: "Dossier en ligne", href: routes.ecoleCandidater },
          { title: "Prendre rendez-vous", subtitle: "Échanger avec l'équipe", href: routes.contact },
        ],
      },
      {
        title: "Financement",
        links: [
          { title: "Financer ma formation", subtitle: "Alternance et prise en charge", href: routes.financerMaFormation },
          { title: "Découvrir les aides", subtitle: "Les dispositifs possibles", href: `${routes.financerMaFormation}#solutions` },
        ],
      },
    ],
    bar: {
      textLink: { label: "Découvrir Byound School →", href: routes.ecole },
      actions: [
        { label: "Accéder à mon espace", href: "/particuliers/login", variant: "secondary" },
        { label: "Candidater", href: routes.ecoleCandidater, variant: "primary" },
      ],
    },
  };

  const business: NeoMegaMenuConfig = {
    id: "entreprises",
    label: "Entreprises",
    href: routes.business,
    tiles: [
      {
        id: "former",
        tone: "navy",
        title: "Former vos équipes",
        description: "Des formations concrètes, en présentiel ou à distance.",
        href: routes.businessFormations,
        cta: "Voir les formations",
        pills: [
          { label: "Négociation", featured: true },
          { label: "Management" },
          { label: "IA" },
          { label: "Soft skills" },
          { label: "Leadership" },
        ],
      },
      {
        id: "plateforme",
        tone: "violet",
        title: "Plateforme de compétences",
        description: "Évaluez, développez et valorisez les compétences de vos équipes.",
        href: routes.businessPlateformeCompetences,
        cta: "Découvrir la plateforme",
        bars: [
          { label: "Écoute", width: "78%" },
          { label: "Négociation", width: "56%" },
          { label: "Leadership", width: "40%" },
        ],
      },
    ],
    side: [
      {
        title: "Ressources",
        links: [
          { title: "Tarifs", subtitle: "RH, Learning, Recruitment", href: routes.tarifs },
          { title: "Financer vos formations", subtitle: "Devis et prise en charge entreprise", href: routes.contact },
          { title: "Open Badges", subtitle: "Certifier les compétences acquises", href: routes.businessOpenBadges },
          { title: "Test", subtitle: "Mesurer le niveau de départ", href: routes.businessDiagnostics },
          { title: "Recruter un alternant", subtitle: "Salaire du jeune et coût entreprise", href: routes.recruterUnAlternant },
        ],
      },
    ],
    bar: {
      note: "Un projet pour vos équipes ? Créez votre espace et invitez vos collaborateurs.",
      textLink: { label: "Byound Business", href: routes.business },
      actions: [
        { label: "Tarifs", href: routes.tarifs, variant: "secondary" },
        { label: "Créer un compte", href: routes.entrepriseSignup, variant: "primary" },
      ],
    },
  };

  const particuliers: NeoMegaMenuConfig = {
    id: "particuliers",
    label: "Particuliers",
    href: routes.particulier,
    tiles: [
      {
        id: "courtes",
        tone: "navy",
        title: "Formations courtes",
        description: "Développez une compétence concrète pour avancer dans votre parcours.",
        href: routes.onlineFormations,
        cta: "Voir les formations",
        pills: [
          { label: "Management", featured: true },
          { label: "IA" },
          { label: "Soft skills" },
          { label: "Communication" },
          { label: "Leadership" },
        ],
      },
      {
        id: "reconversion",
        tone: "violet",
        title: "Reconversion professionnelle",
        description: "Préparez un nouveau métier avec un parcours structuré.",
        href: routes.particulierReconversion,
        cta: "Préparer ma reconversion",
        steps: [
          { label: "Bilan", featured: true },
          { label: "Formation" },
          { label: "Nouveau métier" },
        ],
      },
    ],
    side: [
      {
        title: "Pour bien démarrer",
        links: [
          { title: "Trouver ma formation", subtitle: "Le bon parcours selon votre projet", href: routes.onlineFormations },
          { title: "Financer ma formation", subtitle: "Les dispositifs possibles", href: routes.financement },
          { title: "Prendre rendez-vous", subtitle: "Échanger avec un conseiller", href: routes.contact },
        ],
      },
    ],
    bar: {
      note: "Un projet de formation ou de reconversion ? Parlons-en.",
      textLink: { label: "Byound Life", href: routes.particulier },
      actions: [{ label: "Trouver ma formation", href: routes.onlineFormations, variant: "primary" }],
    },
  };

  const plateforme: NeoMegaMenuConfig = {
    id: "plateforme",
    label: "La plateforme",
    href: routes.businessPlateformeCompetences,
    tiles: [
      {
        id: "profil",
        tone: "navy",
        title: "Profil & progression",
        description: "Suivez vos compétences et votre progression, chapitre après chapitre.",
        href: routes.particulier,
        cta: "Voir le profil",
        progress: { value: "72 %", caption: "Progression du parcours", width: "72%" },
      },
      {
        id: "badges",
        tone: "violet",
        title: "Open Badges",
        description: "Des compétences certifiées, vérifiables et partageables.",
        href: routes.businessOpenBadges,
        cta: "Découvrir les badges",
        medals: ["award", "shield", "plus"],
        medalNote: "Partageables sur LinkedIn",
      },
    ],
    side: [
      {
        title: "Aussi sur la plateforme",
        links: [
          { title: "Tests de compétences", subtitle: "Soft Skills, IDMC, test comportemental", href: routes.businessDiagnostics },
          { title: "Certifications", subtitle: "Valider officiellement vos acquis", href: routes.certifications },
          { title: "Tarifs", subtitle: "Les offres et abonnements", href: routes.tarifs },
        ],
      },
    ],
    bar: {
      note: "Une plateforme pour apprendre, prouver et évoluer.",
      textLink: { label: "Découvrir la plateforme", href: routes.businessPlateformeCompetences },
      actions: [{ label: "Demander une démo", href: routes.businessDemo, variant: "primary" }],
    },
  };

  return [school, business, particuliers, plateforme];
}
