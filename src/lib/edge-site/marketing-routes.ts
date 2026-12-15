import { edgeMarketingHref } from "@/lib/edge-site/edge-marketing-path";

/** Segments URL marketing (sans préfixe /edge-lab). */
export const EDGE_MARKETING_PATHS = {
  home: "/",
  decouvrir: "/#decouvrir-edge",
  apprenants: "/apprenants",
  formations: "/formations",
  formationsBts: "/formations/bts",
  formationsBachelor: "/formations/bachelor",
  formationsMastere: "/formations/mastere",
  /** Hub marque Byound School (landing campagne). */
  ecole: "/ecole",
  ecoleNtcAiBusiness: "/ecole/ntc/ai-business",
  ecoleNtcBusinessSport: "/ecole/ntc/business-sport",
  ecoleNtcRealEstate: "/ecole/ntc/real-estate",
  ecoleNtcProductBuilder: "/ecole/ntc/product-builder",
  ecoleMemRetailExperience: "/ecole/mem/retail-experience",
  ecoleMemMerchandising: "/ecole/mem/merchandising",
  ecoleMemLuxuryPremium: "/ecole/mem/luxury-premium",
  ecoleMemSportRetail: "/ecole/mem/sport-retail",
  ecoleRemAiManagement: "/ecole/rem/ai-management",
  ecoleRemBusinessPerformance: "/ecole/rem/business-performance",
  ecoleRemTransitionInnovation: "/ecole/rem/transition-innovation",
  ecoleRdcGrowthAcquisition: "/ecole/rdc/growth-acquisition",
  ecoleRdcEntrepreneurship: "/ecole/rdc/entrepreneurship",
  ecoleRdcInternationalBusiness: "/ecole/rdc/international-business",
  ecoleRdcStrategicPartnerships: "/ecole/rdc/strategic-partnerships",
  ecoleRpmsPilotageMedicoSocial: "/ecole/rpms/pilotage-medico-social",
  ecoleSamaSecretariatMedicoSocial: "/ecole/sama/secretariat-medico-social",
  ecoleCandidater: "/ecole/candidater",
  ecoleIndicateurs: "/ecole/indicateurs",
  alternativeBts: "/alternative-bts-alternance",
  alternativeBtsNdrc: "/alternative-bts-ndrc",
  alternativeBtsMco: "/alternative-bts-mco",
  alternativeBtsGpme: "/alternative-bts-gpme",
  /** Chooser 3 portes (École / Entreprise / Particulier) — CTA header ambigu. */
  rejoindre: "/rejoindre",
  /** Legacy : redirige vers /ecole (contenu « comprendre l’alternance » dans le hub). */
  alternance: "/alternance",
  admissions: "/admissions",
  financement: "/financement",
  financerMaFormation: "/financer-ma-formation",
  vieEtudiante: "/vie-etudiante",
  certifications: "/certifications",
  business: "/business",
  businessFormerEquipes: "/business/former-vos-equipes",
  businessCatalogue: "/business/catalogue",
  businessParcoursSurMesure: "/business/parcours-sur-mesure",
  businessPresentielDistanciel: "/business/presentiel-distanciel",
  businessAcademie: "/business/academie-interne",
  businessCompetences: "/business/competences",
  businessPlateformeCompetences: "/business/gestion-competences",
  businessPlansProgression: "/business/plans-progression",
  businessCertificationsBiz: "/business/certifications",
  businessOpenBadges: "/business/open-badges",
  businessDiagnostics: "/business/diagnostics",
  businessDeveloppementTalents: "/business/developpement-talents",
  businessIdentifierTalents: "/business/identifier-talents",
  businessEvaluerCompetences: "/business/diagnostics",
  businessOnboarding: "/business/onboarding",
  businessMatchingCandidats: "/business/matching-candidats",
  businessTableauxDeBord: "/business/tableaux-de-bord",
  businessAnalytics: "/business/analytics",
  businessSuiviParcours: "/business/suivi-parcours",
  businessRoiFormation: "/business/roi-formation",
  businessAideDecision: "/business/aide-decision",
  businessSolutions: "/business/solutions",
  businessFormations: "/business/formations-entreprises",
  businessRecrutement: "/business/recrutement",
  recruterUnAlternant: "/recruter-un-alternant",
  businessCasClients: "/business/cas-clients",
  businessDemo: "/business/demo",
  online: "/online",
  onlineFormations: "/online/formations",
  onlineBootcamps: "/online/bootcamps",
  onlineCertifications: "/online/certifications",
  formateursExperts: "/formateurs-experts",
  expertSignup: "/signup/expert",
  expertDashboard: "/dashboard/expert",
  aPropos: "/a-propos",
  notreMission: "/notre-mission",
  ressources: "/ressources",
  blog: "/blog",
  guides: "/guides",
  webinaires: "/webinaires",
  tarifs: "/tarifs",
  entrepriseSignup: "/entreprises/connexion",
  contact: "/contact",
  login: "/login",
  parcours: "/parcours",
  entreprises: "/entreprises",
  financementOpco: "/entreprises/financement-opco",
  particulier: "/particuliers",
  particulierCertifications: "/certifications",
  particulierIA: "/online/formations",
  particulierManagement: "/business/catalogue",
  particulierVente: "/business/former-vos-equipes",
  particulierRh: "/business/former-vos-equipes",
  particulierSoftSkills: "/particuliers/soft-skills",
  particulierDevelopper: "/online",
  particulierEdgeOnline: "/online",
  particulierMicroCertifications: "/certifications",
  particulierOpenBadges: "/business/open-badges",
  particulierCpf: "/financement",
  particulierFranceTravail: "/financement",
  particulierOpco: "/financement",
  particulierFinancementPerso: "/financement",
  particulierReconversion: "/online/reconversion",
  particulierCoaching: "/contact",
  particulierAccompagnement: "/contact",
  formationsSpecialites: "/formations",
  formationsTitresPro: "/alternative-bts-alternance",
} as const;

export type EdgeMarketingRoutes = {
  [K in keyof typeof EDGE_MARKETING_PATHS]: string;
};

export function getEdgeMarketingRoutes(host?: string | null): EdgeMarketingRoutes {
  const mapPath = (path: string) => {
    if (!path.startsWith("/")) return path;
    if (path.includes("#")) {
      const [pathname, hash] = path.split("#");
      const href = edgeMarketingHref(pathname || "/", host);
      return `${href}#${hash}`;
    }
    return edgeMarketingHref(path, host);
  };

  return Object.fromEntries(
    Object.entries(EDGE_MARKETING_PATHS).map(([key, path]) => [key, mapPath(path)]),
  ) as EdgeMarketingRoutes;
}

export function resolveMarketingContentHref(path: string, routes: EdgeMarketingRoutes): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;

  const hashIndex = path.indexOf("#");
  const pathOnly = hashIndex >= 0 ? path.slice(0, hashIndex) : path;
  const hash = hashIndex >= 0 ? path.slice(hashIndex) : "";

  for (const [key, segment] of Object.entries(EDGE_MARKETING_PATHS)) {
    const segmentPath = segment.split("#")[0];
    if (segmentPath === pathOnly || segment === path) {
      const resolved = routes[key as keyof EdgeMarketingRoutes];
      return hash ? `${resolved.split("#")[0]}${hash}` : resolved;
    }
  }

  return path;
}

/** Liens par défaut (dev local avec préfixe /edge-lab). */
export const EDGE_MARKETING_ROUTES = getEdgeMarketingRoutes(null);
