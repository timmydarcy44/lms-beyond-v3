import { getEdgeMarketingRoutes, type EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";
import { EDGE_HERO_IMAGE_URL } from "@/lib/edge-site/constants";
import { getPillarMegaMenus } from "@/lib/edge-site/pillar-mega-menu-data";

/** Logo navbar / footer — Byound blanc (chrome sombre). */
export const EDGE_LOGO_PATH =
  "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Byound/Logo_byound_blanc_sans_fond.png";

/** Logo Byound pour chrome clair (même asset, teinté noir côté composant). */
export const EDGE_LOGO_BLACK_PATH =
  "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Byound/Logo_byound_blanc_sans_fond.png";

export const EDGE_PREMIUM_IMAGES = {
  hero: EDGE_HERO_IMAGE_URL,
  video:
    "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=1600&q=85",
  former:
    "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=800&q=85",
  developper:
    "https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&w=800&q=85",
  recruter:
    "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=85",
  certifier:
    "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&q=85",
  apprenants:
    "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=85",
  business:
    "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=900&q=85",
  /** Capture UI test comportemental (téléphone). */
  diagComportemental:
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/EDGE%20Lab/DIAG_IDMC.png",
} as const;

/** Vidéo carte « Valorisations des compétences » (home). */
export const EDGE_PREMIUM_OPEN_BADGES_VIDEO =
  "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/EDGE%20Lab/presentation%20OB.mp4";

export const EDGE_PREMIUM_AVATARS = [
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&q=80",
  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=80&q=80",
] as const;

export const EDGE_PREMIUM_LOGOS = [
  "DECATHLON",
  "SUEZ",
  "VEOLIA",
  "BNP PARIBAS",
  "SNCF",
  "VINCI",
  "AIRBUS",
] as const;

export function getEdgePremiumConfig(host?: string | null) {
  const R = getEdgeMarketingRoutes(host);

  return {
    links: {
      apprenants: R.apprenants,
      business: R.business,
      particulier: R.particulier,
      tarifs: R.tarifs,
      login: R.login,
      contact: R.contact,
      demo: R.businessDemo,
      formations: R.formations,
      conseiller: R.contact,
      decouvrirEdge: R.decouvrir,
      expertSignup: R.expertSignup,
      expertDashboard: R.expertDashboard,
      formateursExperts: R.formateursExperts,
      home: R.home,
    },
    nav: {
      /** @deprecated Conservé pour compat — piliers Business historiques. */
      pillars: [
        {
          id: "former" as const,
          label: "Former",
          href: R.businessFormerEquipes,
          items: [
            { label: "Former vos équipes", href: R.businessFormerEquipes },
            { label: "Parcours sur mesure", href: R.businessParcoursSurMesure },
            { label: "Intra-entreprise", href: R.businessFormerEquipes },
            { label: "Inter-entreprises", href: R.businessFormerEquipes },
            { label: "Blended learning", href: R.businessPresentielDistanciel },
          ],
        },
        {
          id: "developper" as const,
          label: "Développer",
          href: R.businessDiagnostics,
          items: [
            { label: "Tests de compétences", href: R.businessDiagnostics },
            { label: "Cartographier les compétences", href: R.businessCompetences },
            { label: "Plans de progression", href: R.businessPlansProgression },
            { label: "Certifications", href: R.businessCertificationsBiz },
            { label: "Open Badges", href: R.businessOpenBadges },
          ],
        },
        {
          id: "recruter" as const,
          label: "Recruter",
          href: R.businessRecrutement,
          items: [
            { label: "Identifier les talents", href: R.businessIdentifierTalents },
            { label: "Évaluer les compétences", href: R.businessEvaluerCompetences },
            { label: "Matching compétences", href: R.businessRecrutement },
            { label: "Onboarding", href: R.businessOnboarding },
          ],
        },
        {
          id: "piloter" as const,
          label: "Piloter",
          href: R.businessTableauxDeBord,
          items: [
            { label: "Tableaux de bord", href: R.businessTableauxDeBord },
            { label: "Analytics", href: R.businessAnalytics },
            { label: "ROI formation", href: R.businessRoiFormation },
            { label: "Aide à la décision", href: R.businessAideDecision },
          ],
        },
      ],
      /** Plateforme Byound — outils & preuves de compétences. */
      plateforme: [
        { label: "Profil & progression", href: R.particulier },
        { label: "Open Badges", href: R.businessOpenBadges },
        { label: "Tests de compétences", href: R.businessDiagnostics },
        { label: "Certifications", href: R.certifications },
        { label: "Tarifs", href: R.tarifs },
      ],
      /** @deprecated Alias — utiliser `plateforme`. */
      fonctionnalites: [
        { label: "Profil & progression", href: R.particulier },
        { label: "Certifications", href: R.certifications },
        { label: "Open Badges", href: R.businessOpenBadges },
        { label: "Tests", href: R.businessDiagnostics },
      ],
      ressources: [
        { label: "Blog", href: R.blog },
        { label: "Guides", href: R.guides },
        { label: "Webinaires", href: R.webinaires },
        { label: "FAQ", href: R.contact },
      ],
      /** Mega-menus compacts (legacy pillars — conservés pour pages internes). */
      pillarMegaMenus: getPillarMegaMenus(R),
    },
    megaApprenants: {
      headerTitle: "Byound School",
      headerHref: R.ecole,
      actions: [
        { label: "Candidater", href: R.ecoleCandidater, primary: true },
        { label: "Accéder à mon espace", href: "/particuliers/login", primary: false },
      ],
      columns: [
        {
          title: "Après le bac",
          links: [],
          groups: [
            {
              title: "Business et sales",
              links: [
                { label: "Product Builder", href: R.ecoleNtcProductBuilder },
                { label: "AI Business", href: R.ecoleNtcAiBusiness },
                { label: "Business Sport", href: R.ecoleNtcBusinessSport },
                { label: "Real Estate", href: R.ecoleNtcRealEstate },
              ],
            },
            {
              title: "Retail et luxury",
              links: [
                { label: "Retail Experience", href: R.ecoleMemRetailExperience },
                { label: "Merchandising", href: R.ecoleMemMerchandising },
                { label: "Luxury & Premium", href: R.ecoleMemLuxuryPremium },
                { label: "Sport Retail", href: R.ecoleMemSportRetail },
              ],
            },
            {
              title: "Médico-social",
              links: [
                { label: "Pilotage médico-social", href: R.ecoleRpmsPilotageMedicoSocial },
                { label: "Secrétariat médico-social", href: R.ecoleSamaSecretariatMedicoSocial },
              ],
            },
          ],
        },
        {
          title: "Après le BTS ou équivalent",
          links: [],
          groups: [
            {
              title: "Management",
              links: [
                { label: "AI Management", href: R.ecoleRemAiManagement },
                { label: "Business Performance", href: R.ecoleRemBusinessPerformance },
                { label: "Transition & Innovation", href: R.ecoleRemTransitionInnovation },
              ],
            },
            {
              title: "Business Development",
              links: [
                { label: "Growth & Acquisition", href: R.ecoleRdcGrowthAcquisition },
                { label: "Entrepreneurship", href: R.ecoleRdcEntrepreneurship },
                { label: "International Business", href: R.ecoleRdcInternationalBusiness },
                { label: "Strategic Partnerships", href: R.ecoleRdcStrategicPartnerships },
              ],
            },
          ],
        },
        {
          title: "",
          links: [],
          groups: [
            {
              title: "Candidater",
              links: [
                { label: "Déposer ma candidature", href: R.ecoleCandidater },
                { label: "Prendre rendez-vous", href: R.contact },
              ],
            },
            {
              title: "Financement",
              links: [
                { label: "Financer ma formation", href: R.financerMaFormation },
                { label: "Découvrir les aides", href: `${R.financerMaFormation}#solutions` },
              ],
            },
          ],
        },
      ],
    },
    megaBusiness: {
      headerTitle: "Byound Business",
      headerHref: R.business,
      columns: [
        {
          title: "Offres",
          links: [
            {
              label: "Former vos équipes",
              href: R.businessFormerEquipes,
              description:
                "Des formations concrètes pour développer les compétences de vos collaborateurs.",
            },
            {
              label: "Plateforme de compétences",
              href: R.businessPlateformeCompetences,
              description: "Évaluez, développez et valorisez les compétences de vos équipes.",
            },
            {
              label: "Recruter un alternant",
              href: R.recruterUnAlternant,
              description: "Salaire du jeune et coût pour l’entreprise.",
            },
          ],
        },
      ],
      actions: [
        { label: "Tarifs", href: R.tarifs, primary: false },
        { label: "Créer un compte", href: R.entrepriseSignup, primary: true },
      ],
    },
    megaParticulier: {
      headerTitle: "Byound Life",
      headerHref: R.particulier,
      columns: [
        {
          title: "Offres",
          links: [
            {
              label: "Formations courtes",
              href: R.onlineFormations,
              description: "Développez une compétence concrète pour avancer dans votre parcours.",
            },
            {
              label: "Reconversion professionnelle",
              href: R.particulierReconversion,
              description: "Préparez un nouveau métier avec un parcours structuré.",
            },
          ],
        },
      ],
      actions: [{ label: "Trouver ma formation", href: R.onlineFormations, primary: true }],
    },
    routes: R,
  };
}

export type EdgePremiumConfig = ReturnType<typeof getEdgePremiumConfig>;

const DEFAULT_CONFIG = getEdgePremiumConfig(null);

export const EDGE_PREMIUM_LINKS = DEFAULT_CONFIG.links;

export const EDGE_PREMIUM_NAV = DEFAULT_CONFIG.nav;

export const EDGE_MEGA_APPRENANTS = DEFAULT_CONFIG.megaApprenants;

export const EDGE_MEGA_BUSINESS = DEFAULT_CONFIG.megaBusiness;

export const EDGE_MEGA_PARTICULIER = DEFAULT_CONFIG.megaParticulier;

export type EdgeMegaColumnsData =
  | EdgePremiumConfig["megaApprenants"]
  | EdgePremiumConfig["megaBusiness"]
  | EdgePremiumConfig["megaParticulier"];

export type EdgeMobileNavCategory = {
  id: string;
  label: string;
  links: { label: string; href: string }[];
};

export function getMobileNavCategories(config: EdgePremiumConfig): EdgeMobileNavCategory[] {
  const R = config.routes;
  return [
    {
      id: "alternants",
      label: "École",
      links: config.megaApprenants.columns.flatMap((col) => {
        const grouped = "groups" in col ? col.groups.flatMap((group) => group.links) : [];
        return [...col.links, ...grouped].map((link) => ({ label: link.label, href: link.href }));
      }),
    },
    {
      id: "entreprises",
      label: "Entreprises",
      links: config.megaBusiness.columns.flatMap((col) =>
        col.links.map((link) => ({ label: link.label, href: link.href })),
      ),
    },
    {
      id: "particuliers",
      label: "Particuliers",
      links: config.megaParticulier.columns.flatMap((col) =>
        col.links.map((link) => ({ label: link.label, href: link.href })),
      ),
    },
    {
      id: "plateforme",
      label: "La plateforme",
      links: [...config.nav.plateforme],
    },
    {
      id: "a-propos",
      label: "À propos",
      links: [{ label: "À propos", href: R.aPropos }],
    },
    {
      id: "compte",
      label: "Compte",
      links: [
        { label: "Connexion", href: R.login },
        { label: "Créer un compte", href: R.entrepriseSignup },
        { label: "Tarifs", href: R.tarifs },
      ],
    },
  ];
}

export type { EdgeMarketingRoutes };
