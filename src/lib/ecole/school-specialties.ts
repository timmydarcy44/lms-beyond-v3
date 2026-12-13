import type { CfaSpecialization } from "@/lib/cfa-applications";
import { EDGE_PREMIUM_IMAGES } from "@/lib/edge-site/premium-constants";
import type { EdgeMarketingRoutes } from "@/lib/edge-site/marketing-routes";

export type SchoolTitleCode = "NTC" | "MEM" | "REM" | "RDC" | "RPMS" | "SAMA";
export type SchoolUniverse = "vente" | "retail" | "sport" | "ia" | "management" | "medico-social";

export type SchoolSpecialty = {
  id: string;
  name: string;
  titleCode: SchoolTitleCode;
  levelLabel: "Bac" | "Bac+2" | "Bac+3";
  duration: "1 an · alternance";
  univers: SchoolUniverse[];
  badge: string;
  accroche: string;
  description: string;
  hrefKey: keyof EdgeMarketingRoutes;
  /** Couleur de la médaille — source unique pour pastilles, hero et pages cursus. */
  color: string;
  gradient: string;
  heroOrder: number;
  showInHero: boolean;
  /** Uniquement si droit_image_ok. */
  videoUrl: string | null;
  /** Cover page cursus (hero existant). */
  posterUrl: string | null;
  droitImageOk: boolean;
};

export const SCHOOL_TITLE_FULL: Record<SchoolTitleCode, string> = {
  NTC: "Négociateur technico-commercial",
  MEM: "Manager d’établissement marchand",
  /** Intitulé officiel REM non confirmé — ne pas inventer. */
  REM: "Titre professionnel de niveau 6 · Management",
  RDC: "Responsable de développement commercial",
  RPMS: "Responsable de petite ou moyenne structure",
  SAMA: "Secrétaire assistant médico-administratif",
};

export const SCHOOL_RNCP: Record<SchoolTitleCode, { code: string; href: string } | null> = {
  NTC: { code: "RNCP39063", href: "https://www.francecompetences.fr/recherche/rncp/39063/" },
  MEM: { code: "RNCP41853", href: "https://www.francecompetences.fr/recherche/rncp/41853/" },
  REM: null,
  RDC: null,
  RPMS: { code: "RNCP38575", href: "https://www.francecompetences.fr/recherche/rncp/38575/" },
  SAMA: { code: "RNCP40800", href: "https://www.francecompetences.fr/recherche/rncp/40800/" },
};

export const SCHOOL_UNIVERSE_FILTERS: Array<{ id: "tous" | SchoolUniverse; label: string }> = [
  { id: "tous", label: "Tous" },
  { id: "vente", label: "Vente et business" },
  { id: "sport", label: "Sport" },
  { id: "retail", label: "Retail et luxe" },
  { id: "ia", label: "IA et digital" },
  { id: "management", label: "Management et entrepreneuriat" },
  { id: "medico-social", label: "Médico-social" },
];

export type SchoolUniverseConfig = {
  id: SchoolUniverse;
  slug: SchoolUniverse;
  label: string;
  color: string;
  /** Teinte texte, contrastée AA sur fond blanc. */
  textColor: string;
  question: string;
  visualTitle: string;
  description: string;
  photoUrl: string | null;
  photoAlt: string;
  order: number;
  specialtyIds: string[];
};

export const SCHOOL_UNIVERSES: SchoolUniverseConfig[] = [
  {
    id: "vente",
    slug: "vente",
    label: "Vente et business",
    color: "#6E5BFF",
    textColor: "#5340E8",
    question: "Vous aimez convaincre ?",
    visualTitle: "Faites de la vente votre métier",
    description: "De la négociation au développement international, à Bac+2 ou Bac+3.",
    photoUrl: null,
    photoAlt: "Situation de vente et de négociation en entreprise",
    order: 1,
    specialtyIds: ["real-estate", "growth-acquisition", "international-business", "strategic-partnerships"],
  },
  {
    id: "sport",
    slug: "sport",
    label: "Sport",
    color: "#E0703A",
    textColor: "#C45A24",
    question: "Vous vivez pour le sport ?",
    visualTitle: "Faites du sport votre métier",
    description: "Sponsoring, clubs et magasin de sport, à Bac+2.",
    photoUrl: null,
    photoAlt: "Professionnels du sport et du business autour d’un terrain",
    order: 2,
    specialtyIds: ["business-sport", "sport-retail"],
  },
  {
    id: "retail",
    slug: "retail",
    label: "Retail et luxe",
    color: "#B8862F",
    textColor: "#8A6420",
    question: "Le beau, le service ?",
    visualTitle: "Faites du retail votre métier",
    description: "Magasin, merchandising et maisons premium, à Bac+2.",
    photoUrl: null,
    photoAlt: "Espace de vente retail et relation client",
    order: 3,
    specialtyIds: ["retail-experience", "merchandising", "luxury-premium"],
  },
  {
    id: "ia",
    slug: "ia",
    label: "IA et digital",
    color: "#2D7BE0",
    textColor: "#1D63C4",
    question: "Curieux des outils ?",
    visualTitle: "Faites de l’IA votre métier",
    description: "Vendre, prototyper ou manager avec l’intelligence artificielle, à Bac+2 ou Bac+3.",
    photoUrl: null,
    photoAlt: "Équipe utilisant des outils d’intelligence artificielle au travail",
    order: 4,
    specialtyIds: ["ai-business", "product-builder", "ai-management"],
  },
  {
    id: "management",
    slug: "management",
    label: "Management et entrepreneuriat",
    color: "#C2456E",
    textColor: "#A83258",
    question: "Envie de diriger ?",
    visualTitle: "Faites du management votre métier",
    description: "Piloter une équipe, une performance ou un projet, à Bac+3.",
    photoUrl: null,
    photoAlt: "Manager en situation de pilotage d’équipe",
    order: 5,
    specialtyIds: ["business-performance", "transition-innovation", "entrepreneurship"],
  },
  {
    id: "medico-social",
    slug: "medico-social",
    label: "Médico-social",
    color: "#1B6B5A",
    textColor: "#145A4C",
    question: "Vous voulez accompagner ?",
    visualTitle: "Faites du médico-social votre métier",
    description: "Piloter une structure ou tenir le secrétariat d’un établissement, à Caen.",
    photoUrl: null,
    photoAlt: "Équipe d’un établissement médico-social",
    order: 6,
    specialtyIds: ["pilotage-medico-social", "secretariat-medico-social"],
  },
];

/** Mention réglementaire du certificat Qualiopi : à coller dès fourniture. Sans ce texte, pas de logo. */
export const QUALIOPI_CERTIFICATE_MENTION: string | null = null;

export type SchoolTestimonial = {
  id: string;
  firstName: string;
  roleLabel: string;
  company: string | null;
  quote: string;
  videoUrl: string | null;
  posterUrl: string | null;
  captionsUrl: string | null;
  droitImageOk: boolean;
  published: boolean;
};

export const SCHOOL_TESTIMONIALS: SchoolTestimonial[] = [];

/** Spécialités live. Vidéos / posters absents tant que droit_image_ok n’est pas vrai. */
export const SCHOOL_SPECIALTIES: SchoolSpecialty[] = [
  {
    id: "ai-business",
    name: "AI Business",
    titleCode: "NTC",
    levelLabel: "Bac+2",
    duration: "1 an · alternance",
    univers: ["ia"],
    badge: "Bac+2 · NTC · spécialité IA",
    accroche: "Vendre avec l’intelligence artificielle.",
    description: "Négociation technico-commerciale avec une spécialisation intelligence artificielle appliquée au business.",
    hrefKey: "ecoleNtcAiBusiness",
    color: "#1A3A8A",
    gradient: "linear-gradient(180deg, #1A3A8A 0%, #070C1C 100%)",
    heroOrder: 3,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "business-sport",
    name: "Business Sport",
    titleCode: "NTC",
    levelLabel: "Bac+2",
    duration: "1 an · alternance",
    univers: ["sport"],
    badge: "Bac+2 · NTC · spécialité sport",
    accroche: "Partenariats, sponsoring, vente dans le sport.",
    description: "Commerce et développement business dans l’univers du sport et des marques.",
    hrefKey: "ecoleNtcBusinessSport",
    color: "#D4AF37",
    gradient: "linear-gradient(180deg, #D4AF37 0%, #070C1C 100%)",
    heroOrder: 2,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "real-estate",
    name: "Real Estate",
    titleCode: "NTC",
    levelLabel: "Bac+2",
    duration: "1 an · alternance",
    univers: ["vente"],
    badge: "Bac+2 · NTC · immobilier",
    accroche: "Les métiers de l’immobilier.",
    description: "Négociation et relation client appliquées à l’immobilier et aux projets immobiliers.",
    hrefKey: "ecoleNtcRealEstate",
    color: "#C9A227",
    gradient: "linear-gradient(180deg, #C9A227 0%, #070C1C 100%)",
    heroOrder: 4,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "product-builder",
    name: "Product Builder",
    titleCode: "NTC",
    levelLabel: "Bac+2",
    duration: "1 an · alternance",
    univers: ["ia"],
    badge: "Bac+2 · NTC · Product Builder",
    accroche: "Le commercial qui sait construire.",
    description:
      "Négociation technico-commerciale avec une spécialisation Product Builder : discovery, prototypage no-code et IA, pitch et passage à l’échelle.",
    hrefKey: "ecoleNtcProductBuilder",
    color: "#7B2FFF",
    gradient: "linear-gradient(180deg, #7B2FFF 0%, #070C1C 100%)",
    heroOrder: 17,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "retail-experience",
    name: "Retail Experience",
    titleCode: "MEM",
    levelLabel: "Bac+2",
    duration: "1 an · alternance",
    univers: ["retail"],
    badge: "Bac+2 · MEM · magasin",
    accroche: "L’expérience client en magasin.",
    description: "Manager d’établissement marchand avec une spécialisation expérience client en magasin et en ligne.",
    hrefKey: "ecoleMemRetailExperience",
    color: "#D07A2C",
    gradient: "linear-gradient(180deg, #D07A2C 0%, #070C1C 100%)",
    heroOrder: 5,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "merchandising",
    name: "Merchandising",
    titleCode: "MEM",
    levelLabel: "Bac+2",
    duration: "1 an · alternance",
    univers: ["retail"],
    badge: "Bac+2 · MEM · merchandising",
    accroche: "Mettre les produits en valeur.",
    description: "Manager d’établissement marchand avec une spécialisation mise en scène de l’offre et performance de l’espace.",
    hrefKey: "ecoleMemMerchandising",
    color: "#12A39A",
    gradient: "linear-gradient(180deg, #12A39A 0%, #070C1C 100%)",
    heroOrder: 6,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "luxury-premium",
    name: "Luxury & Premium",
    titleCode: "MEM",
    levelLabel: "Bac+2",
    duration: "1 an · alternance",
    univers: ["retail"],
    badge: "Bac+2 · MEM · luxe",
    accroche: "Les marques haut de gamme.",
    description: "Manager d’établissement marchand avec une spécialisation codes du luxe et relation client d’exception.",
    hrefKey: "ecoleMemLuxuryPremium",
    color: "#C4A574",
    gradient: "linear-gradient(180deg, #C4A574 0%, #070C1C 100%)",
    heroOrder: 1,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "sport-retail",
    name: "Sport Retail",
    titleCode: "MEM",
    levelLabel: "Bac+2",
    duration: "1 an · alternance",
    univers: ["sport"],
    badge: "Bac+2 · MEM · sport",
    accroche: "La vente d’articles de sport.",
    description: "Manager d’établissement marchand avec une spécialisation magasin de sport et boutique de club.",
    hrefKey: "ecoleMemSportRetail",
    color: "#1E4FA3",
    gradient: "linear-gradient(180deg, #1E4FA3 0%, #070C1C 100%)",
    heroOrder: 7,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "ai-management",
    name: "AI Management",
    titleCode: "REM",
    levelLabel: "Bac+3",
    duration: "1 an · alternance",
    univers: ["ia"],
    badge: "Bac+3 · REM · IA",
    accroche: "Piloter une équipe avec l’IA.",
    description: "Titre professionnel de niveau 6, spécialisation management : déploiement et adoption de l’IA en équipe.",
    hrefKey: "ecoleRemAiManagement",
    color: "#D63B7A",
    gradient: "linear-gradient(180deg, #D63B7A 0%, #070C1C 100%)",
    heroOrder: 8,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "business-performance",
    name: "Business Performance",
    titleCode: "REM",
    levelLabel: "Bac+3",
    duration: "1 an · alternance",
    univers: ["management"],
    badge: "Bac+3 · REM · performance",
    accroche: "Améliorer les résultats.",
    description: "Titre professionnel de niveau 6, spécialisation management : chiffres, processus et data pour piloter la performance.",
    hrefKey: "ecoleRemBusinessPerformance",
    color: "#C9A227",
    gradient: "linear-gradient(180deg, #C9A227 0%, #070C1C 100%)",
    heroOrder: 9,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "transition-innovation",
    name: "Transition & Innovation",
    titleCode: "REM",
    levelLabel: "Bac+3",
    duration: "1 an · alternance",
    univers: ["management"],
    badge: "Bac+3 · REM · transition",
    accroche: "Conduire le changement.",
    description: "Titre professionnel de niveau 6, spécialisation management : RSE, innovation et transformation.",
    hrefKey: "ecoleRemTransitionInnovation",
    color: "#3DB89A",
    gradient: "linear-gradient(180deg, #3DB89A 0%, #070C1C 100%)",
    heroOrder: 10,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "growth-acquisition",
    name: "Growth & Acquisition",
    titleCode: "RDC",
    levelLabel: "Bac+3",
    duration: "1 an · alternance",
    univers: ["vente"],
    badge: "Bac+3 · RDC · growth",
    accroche: "Trouver de nouveaux clients.",
    description: "Responsable de développement commercial avec une spécialisation acquisition, expérimentation et croissance.",
    hrefKey: "ecoleRdcGrowthAcquisition",
    color: "#7B6CFF",
    gradient: "linear-gradient(180deg, #7B6CFF 0%, #070C1C 100%)",
    heroOrder: 11,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "entrepreneurship",
    name: "Entrepreneurship",
    titleCode: "RDC",
    levelLabel: "Bac+3",
    duration: "1 an · alternance",
    univers: ["management"],
    badge: "Bac+3 · RDC · entreprendre",
    accroche: "Créer et lancer son projet.",
    description: "Responsable de développement commercial avec une spécialisation création, financement et lancement de projet.",
    hrefKey: "ecoleRdcEntrepreneurship",
    color: "#E0703A",
    gradient: "linear-gradient(180deg, #E0703A 0%, #070C1C 100%)",
    heroOrder: 12,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "international-business",
    name: "International Business",
    titleCode: "RDC",
    levelLabel: "Bac+3",
    duration: "1 an · alternance",
    univers: ["vente"],
    badge: "Bac+3 · RDC · international",
    accroche: "Vendre à l’international.",
    description: "Responsable de développement commercial avec une spécialisation export, implantation et opérations internationales.",
    hrefKey: "ecoleRdcInternationalBusiness",
    color: "#2FA36B",
    gradient: "linear-gradient(180deg, #2FA36B 0%, #070C1C 100%)",
    heroOrder: 13,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "strategic-partnerships",
    name: "Strategic Partnerships",
    titleCode: "RDC",
    levelLabel: "Bac+3",
    duration: "1 an · alternance",
    univers: ["vente"],
    badge: "Bac+3 · RDC · partenariats",
    accroche: "Construire des partenariats.",
    description: "Responsable de développement commercial avec une spécialisation alliances, mécénat et réseaux d’affaires.",
    hrefKey: "ecoleRdcStrategicPartnerships",
    color: "#8A93A8",
    gradient: "linear-gradient(180deg, #8A93A8 0%, #070C1C 100%)",
    heroOrder: 14,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "pilotage-medico-social",
    name: "Pilotage médico-social",
    titleCode: "RPMS",
    levelLabel: "Bac+2",
    duration: "1 an · alternance",
    univers: ["medico-social"],
    badge: "Bac+2 · RPMS · médico-social",
    accroche: "Diriger une structure médico-sociale.",
    description:
      "Titre professionnel Responsable de petite ou moyenne structure, spécialisation Pilotage médico-social : équipe, offre, financements et qualité.",
    hrefKey: "ecoleRpmsPilotageMedicoSocial",
    color: "#1B6B5A",
    gradient: "linear-gradient(180deg, #1B6B5A 0%, #070C1C 100%)",
    heroOrder: 15,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
  {
    id: "secretariat-medico-social",
    name: "Secrétariat médico-social",
    titleCode: "SAMA",
    levelLabel: "Bac",
    duration: "1 an · alternance",
    univers: ["medico-social"],
    badge: "Bac · SAMA · médico-social",
    accroche: "Le premier visage de l’accompagnement.",
    description:
      "Titre professionnel Secrétaire assistant médico-administratif, spécialisation Secrétariat médico-social : accueil, dossiers et aides des usagers.",
    hrefKey: "ecoleSamaSecretariatMedicoSocial",
    color: "#2A6F97",
    gradient: "linear-gradient(180deg, #2A6F97 0%, #070C1C 100%)",
    heroOrder: 16,
    showInHero: true,
    videoUrl: null,
    posterUrl: null,
    droitImageOk: false,
  },
];

/** Open Badge de spécialisation (un par cursus), déjà publié sur les pages programme. */
export const SCHOOL_SPECIALTY_OPEN_BADGE: Record<string, string> = {
  "ai-business":
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/AI%20Business/Byound%20AI%20Business.png",
  "business-sport":
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/Business%20Sport/business-sport-dore.png",
  "real-estate":
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/Real%20Estate/real-estate.png",
  "product-builder":
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/Product%20Building/Badge%2005-Product-Builder.png",
  "retail-experience":
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/Retail%20experience/retail-experience-gold-shine.png",
  merchandising:
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/Merchandising/merchandising.png",
  "luxury-premium":
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/Luxe%20et%20premium/luxury-premium.png",
  "sport-retail":
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/Sport%20retail/sport-retail.png",
  "ai-management":
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/AI%20Management/05-AI-Management.png",
  "business-performance":
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/Business%20performance/05-Business-Performance.png",
  "transition-innovation":
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/Transition%20et%20innovation/05-Transition-Innovation.png",
  "growth-acquisition":
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/Growth%20et%20acquisitions/05-Growth-Acquisition.png",
  entrepreneurship:
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/Entrepreneurship/05-Entrepreneurship.png",
  "international-business":
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/Commerce%20international/Badge%20Byound%20vert%20emeraude%20du%20commerce%20international-2.png",
  "strategic-partnerships":
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/Strategic%20partnerships/05-Strategic-Partnerships.png",
  "pilotage-medico-social":
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/RPMS%20Medico%20social/environnement%20medico%20social.png",
  "secretariat-medico-social":
    "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/App/Badges/SAMA/accueil%20des%20publics%20fragiles.png",
};

export const SCHOOL_CFA_KEY: Record<string, CfaSpecialization> = {
  "ai-business": "ai_business",
  "business-sport": "sport_business",
  "real-estate": "real_estate",
  "product-builder": "product_builder",
  "retail-experience": "retail_experience",
  merchandising: "merchandising",
  "luxury-premium": "luxury_premium",
  "sport-retail": "sport_retail",
  "ai-management": "ai_management",
  "business-performance": "business_performance",
  "transition-innovation": "transition_innovation",
  "growth-acquisition": "growth_acquisition",
  entrepreneurship: "entrepreneurship",
  "international-business": "international_business",
  "strategic-partnerships": "strategic_partnerships",
  "pilotage-medico-social": "rpms_medico_social",
  "secretariat-medico-social": "sama_medico_social",
};

/** Covers déjà utilisées sur les pages cursus (hero / fallback). */
export const SCHOOL_COVER_FALLBACKS: Record<string, string> = {
  "ai-business": EDGE_PREMIUM_IMAGES.business,
  "business-sport":
    "https://images.unsplash.com/photo-1461896836934-ffe607ba6851?auto=format&fit=crop&w=1200&q=80",
  "real-estate":
    "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80",
  "product-builder":
    "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80",
  "retail-experience": EDGE_PREMIUM_IMAGES.recruter,
  merchandising: EDGE_PREMIUM_IMAGES.former,
  "luxury-premium": EDGE_PREMIUM_IMAGES.developper,
  "sport-retail": EDGE_PREMIUM_IMAGES.apprenants,
  "ai-management": EDGE_PREMIUM_IMAGES.video,
  "business-performance": EDGE_PREMIUM_IMAGES.certifier,
  "transition-innovation": EDGE_PREMIUM_IMAGES.former,
  "growth-acquisition": EDGE_PREMIUM_IMAGES.business,
  entrepreneurship: EDGE_PREMIUM_IMAGES.developper,
  "international-business": EDGE_PREMIUM_IMAGES.hero,
  "strategic-partnerships": EDGE_PREMIUM_IMAGES.recruter,
  "pilotage-medico-social":
    "https://images.unsplash.com/photo-1576091160399-112ba8d25d1f?auto=format&fit=crop&w=1200&q=80",
  "secretariat-medico-social":
    "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1200&q=80",
};

export function applySchoolCovers(
  facts: Array<{ specialization: string; heroImageUrl: string }>,
): SchoolSpecialty[] {
  const bySpec = new Map(facts.map((item) => [item.specialization, item.heroImageUrl.trim()]));
  return SCHOOL_SPECIALTIES.map((item) => {
    const cfa = SCHOOL_CFA_KEY[item.id];
    const fromProgram = cfa ? bySpec.get(cfa) : "";
    const cover = fromProgram || SCHOOL_COVER_FALLBACKS[item.id] || null;
    return { ...item, posterUrl: cover };
  });
}

export function schoolHeroSpecialties(list?: SchoolSpecialty[]) {
  return (list ?? SCHOOL_SPECIALTIES)
    .filter((item) => item.showInHero)
    .sort((a, b) => a.heroOrder - b.heroOrder);
}

export function schoolSpecialtiesByUniverse(
  universe: "tous" | SchoolUniverse,
  list: SchoolSpecialty[] = SCHOOL_SPECIALTIES,
) {
  if (universe === "tous") return list;
  return list.filter((item) => item.univers.includes(universe));
}

export function schoolSpecialtyById(id: string, list: SchoolSpecialty[] = SCHOOL_SPECIALTIES) {
  return list.find((item) => item.id === id) ?? null;
}

export function parseSchoolUniverse(value: string | undefined | null): SchoolUniverse | null {
  if (!value) return null;
  return SCHOOL_UNIVERSES.some((item) => item.id === value) ? (value as SchoolUniverse) : null;
}

export function schoolUniverseTiles(list: SchoolSpecialty[] = SCHOOL_SPECIALTIES) {
  const byId = new Map(list.map((item) => [item.id, item]));
  return [...SCHOOL_UNIVERSES]
    .sort((a, b) => a.order - b.order)
    .map((universe) => {
      const specialties = universe.specialtyIds
        .map((id) => byId.get(id))
        .filter((item): item is SchoolSpecialty => Boolean(item));
      const authorized = specialties.find((item) => item.droitImageOk && item.posterUrl);
      const anyCover = specialties.find((item) => item.posterUrl);
      const posterUrl = universe.photoUrl || authorized?.posterUrl || anyCover?.posterUrl || null;
      return {
        ...universe,
        count: specialties.length,
        specialties,
        posterUrl,
      };
    });
}

export function unassignedSchoolSpecialties(list: SchoolSpecialty[] = SCHOOL_SPECIALTIES) {
  const assigned = new Set(SCHOOL_UNIVERSES.flatMap((item) => item.specialtyIds));
  return list.filter((item) => !assigned.has(item.id));
}

export function publishedSchoolTestimonials(list: SchoolTestimonial[] = SCHOOL_TESTIMONIALS) {
  return list.filter(
    (item) => item.published && item.droitImageOk && (!item.videoUrl || Boolean(item.captionsUrl)),
  );
}

export const SCHOOL_PARENTS_FAQ = [
  {
    question: "Les titres sont-ils reconnus par l’État ?",
    answer:
      "Oui. Ce sont des titres professionnels du ministère du Travail, inscrits au RNCP : SAMA au niveau 4 (Bac), NTC, MEM et RPMS au niveau 5 (Bac+2), REM et RDC au niveau 6 (Bac+3). Ce ne sont pas des BTS.",
  },
  {
    question: "Combien cela coûte-t-il pour la famille ?",
    answer:
      "En alternance, la formation est prise en charge. L’apprenti est rémunéré. 0 € de frais de scolarité pour l’apprenant.",
  },
  {
    question: "Faut-il déjà une entreprise pour candidater ?",
    answer:
      "Non. Vous déposez le dossier en ligne, vous passez le challenge et les tests Byound. Ensuite, on match votre profil avec nos offres d’alternance.",
  },
  {
    question: "Est-ce un BTS ?",
    answer:
      "Non. Les cursus Byound School sont des titres professionnels, pas des BTS. Si vous cherchiez un BTS NDRC, MCO ou GPME, les équivalences métier sont présentées sur la page Alternatives au BTS.",
  },
] as const;
