export type SeoCluster = "cfa_local" | "of_national" | "cursus" | "generic";

export type SeoKeywordStrategy = {
  prefix: string;
  cluster: SeoCluster;
  primary: string;
  secondary: string[];
  avoid: string[];
  titlePattern: string;
  brief: string;
};

/** Faits établissement utilisables par l’IA même s’ils manquent dans l’extrait HTML. */
export const SEO_ORG_FACTS = [
  "Byound est un organisme de formation certifié Qualiopi.",
  "Byound School est une école en alternance à Caen et au Havre, en Normandie.",
  "Les cursus Byound School sont des titres RNCP (NTC, MEM, REM, RDC), pas des BTS.",
  "Byound Business forme les équipes en entreprise partout en France (intra, LMS, Open Badges, compétences), sans se limiter à une ville.",
].join(" ");

const AVOID_BTS = ["BTS MCO", "BTS NDRC", "BTS GPME", "école de commerce générique sans Caen, Le Havre ni métier"];
const AVOID_CFA_GEO = ["CFA Caen", "CFA Le Havre", "école de commerce Caen", "école de commerce Le Havre"];

const RULES: SeoKeywordStrategy[] = [
  {
    prefix: "/ecole/ntc/ai-business",
    cluster: "cursus",
    primary: "formation commercial IA Caen",
    secondary: ["formation commercial IA Le Havre", "négociateur technico-commercial IA", "bachelor IA business alternance"],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound School",
    brief: "Fiche NTC × IA. Mot-clé local unique ; ne pas se battre sur BTS.",
  },
  {
    prefix: "/ecole/ntc/business-sport",
    cluster: "cursus",
    primary: "formation business sport Caen",
    secondary: ["formation business sport Le Havre", "commerce sport alternance Caen"],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound School",
    brief: "Spécialité sport business en alternance à Caen.",
  },
  {
    prefix: "/ecole/ntc/real-estate",
    cluster: "cursus",
    primary: "formation commerciale immobilier Caen",
    secondary: ["formation commerciale immobilier Le Havre", "NTC immobilier alternance"],
    avoid: ["BTS professions immobilières"],
    titlePattern: "[mot-clé] | Byound School",
    brief: "NTC immobilier, pas un BTS PI.",
  },
  {
    prefix: "/ecole/mem/retail-experience",
    cluster: "cursus",
    primary: "manager magasin alternance Caen",
    secondary: ["manager magasin alternance Le Havre", "expérience client retail Caen"],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound School",
    brief: "MEM expérience client.",
  },
  {
    prefix: "/ecole/mem/merchandising",
    cluster: "cursus",
    primary: "formation merchandising Caen",
    secondary: ["formation merchandising Le Havre", "visual merchandising alternance"],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound School",
    brief: "MEM merchandising.",
  },
  {
    prefix: "/ecole/mem/luxury-premium",
    cluster: "cursus",
    primary: "formation luxe Caen alternance",
    secondary: ["formation luxe Le Havre", "relation client luxe"],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound School",
    brief: "MEM luxe et premium.",
  },
  {
    prefix: "/ecole/mem/sport-retail",
    cluster: "cursus",
    primary: "formation magasin de sport Caen",
    secondary: ["formation magasin de sport Le Havre", "retail sport alternance"],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound School",
    brief: "MEM sport retail.",
  },
  {
    prefix: "/ecole/rem/ai-management",
    cluster: "cursus",
    primary: "formation IA management commercial",
    secondary: ["adoption IA équipe commerciale Caen", "formation IA management Le Havre"],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound School",
    brief: "REM déploiement de l’IA côté commercial.",
  },
  {
    prefix: "/ecole/rem/business-performance",
    cluster: "cursus",
    primary: "formation performance commerciale data",
    secondary: ["responsable développement commercial Caen", "formation performance commerciale Le Havre"],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound School",
    brief: "REM chiffres, process, data.",
  },
  {
    prefix: "/ecole/rem/transition-innovation",
    cluster: "cursus",
    primary: "formation RSE innovation commerciale",
    secondary: ["transition entreprise alternance Caen", "formation RSE commerciale Le Havre"],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound School",
    brief: "REM transition et innovation.",
  },
  {
    prefix: "/ecole/rdc/growth-acquisition",
    cluster: "cursus",
    primary: "formation growth acquisition",
    secondary: ["acquisition commerciale alternance"],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound School",
    brief: "RDC growth.",
  },
  {
    prefix: "/ecole/rdc/entrepreneurship",
    cluster: "cursus",
    primary: "formation entrepreneuriat alternance Caen",
    secondary: ["formation entrepreneuriat Le Havre", "création d’entreprise bachelor"],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound School",
    brief: "RDC entrepreneurship.",
  },
  {
    prefix: "/ecole/rdc/international-business",
    cluster: "cursus",
    primary: "formation commerce international Caen",
    secondary: ["formation commerce international Le Havre", "export développement commercial"],
    avoid: ["BTS commerce international"],
    titlePattern: "[mot-clé] | Byound School",
    brief: "RDC international, pas le BTS CI.",
  },
  {
    prefix: "/ecole/rdc/strategic-partnerships",
    cluster: "cursus",
    primary: "formation partenariats stratégiques",
    secondary: ["alliances commerciales"],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound School",
    brief: "RDC partenariats.",
  },
  {
    prefix: "/business/former-vos-equipes",
    cluster: "of_national",
    primary: "formation intra-entreprise commerciale",
    secondary: ["former vos équipes commerciales", "organisme de formation Qualiopi"],
    avoid: [...AVOID_CFA_GEO, "BTS"],
    titlePattern: "[mot-clé] | Byound",
    brief: "OF national, pas de geo Caen ni Le Havre. Intra-entreprise commerciale.",
  },
  {
    prefix: "/business/formations-entreprises",
    cluster: "of_national",
    primary: "formation en entreprise",
    secondary: ["organisme de formation commerciale", "Qualiopi OPCO"],
    avoid: [...AVOID_CFA_GEO, "BTS"],
    titlePattern: "[mot-clé] | Organisme de formation | Byound",
    brief: "Catalogue OF. Mot-clé d’achat, pas un slogan de marque.",
  },
  {
    prefix: "/business/academie-interne",
    cluster: "of_national",
    primary: "académie interne entreprise",
    secondary: ["académie d’entreprise", "LMS compétences"],
    avoid: AVOID_CFA_GEO,
    titlePattern: "[mot-clé] | Byound",
    brief: "Académie interne, angle EdTech / OF.",
  },
  {
    prefix: "/business/open-badges",
    cluster: "of_national",
    primary: "Open Badges entreprise",
    secondary: ["certification compétences Open Badges"],
    avoid: AVOID_CFA_GEO,
    titlePattern: "[mot-clé] | Byound",
    brief: "Longue traîne peu saturée.",
  },
  {
    prefix: "/business/gestion-competences",
    cluster: "of_national",
    primary: "gestion des compétences entreprise",
    secondary: ["cartographie compétences", "LMS compétences"],
    avoid: AVOID_CFA_GEO,
    titlePattern: "[mot-clé] | Byound",
    brief: "Pilotage compétences B2B.",
  },
  {
    prefix: "/entreprises/financement-opco",
    cluster: "of_national",
    primary: "financement OPCO formation commerciale",
    secondary: ["prise en charge OPCO Qualiopi"],
    avoid: AVOID_CFA_GEO,
    titlePattern: "[mot-clé] | Byound",
    brief: "Intention financement OF.",
  },
  {
    prefix: "/business/demo",
    cluster: "of_national",
    primary: "démo organisme de formation",
    secondary: ["démo LMS compétences"],
    avoid: AVOID_CFA_GEO,
    titlePattern: "[mot-clé] | Byound",
    brief: "Conversion, mot-clé démo + OF.",
  },
  {
    prefix: "/business",
    cluster: "of_national",
    primary: "organisme de formation commerciale Qualiopi",
    secondary: [
      "formation en entreprise",
      "formation commerciale IA",
      "formation intra-entreprise commerciale",
    ],
    avoid: [...AVOID_CFA_GEO, "BTS MCO", "slogan sans mot-clé"],
    titlePattern: "[mot-clé] | Byound",
    brief:
      "Hub OF France. Ne pas écrire un slogan de marque. Mettre le mot-clé en tête. Qualiopi dans le title. Ne pas viser « organisme de formation » seul. Ne pas copier Cegos (stage 1-2 jours) : parler parcours, équipes, compétences. Pas de geo Caen / Le Havre.",
  },
  {
    prefix: "/ecole/candidater",
    cluster: "cfa_local",
    primary: "candidater école alternance Caen",
    secondary: ["candidature Byound School Le Havre", "CFA Caen candidature", "CFA Le Havre candidature"],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound School",
    brief: "Tunnel candidature. Deux campus (Caen, Le Havre). Pas de BTS.",
  },
  {
    prefix: "/alternance",
    cluster: "cfa_local",
    primary: "CFA Caen et Le Havre",
    secondary: ["CFA Caen", "CFA Le Havre", "contrat d’apprentissage Caen", "contrat d’apprentissage Le Havre"],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound School",
    brief: "Redirect vers /ecole. Mots-clés CFA des deux villes.",
  },
  {
    prefix: "/ecole",
    cluster: "cfa_local",
    primary: "école en alternance Caen Le Havre",
    secondary: [
      "CFA Caen",
      "CFA Le Havre",
      "école en alternance Caen",
      "école en alternance Le Havre",
      "bachelor en alternance Caen",
      "bachelor en alternance Le Havre",
    ],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound School",
    brief:
      "Hub école. Deux campus : Caen et Le Havre. Title avec les deux villes. Ne pas se présenter comme une école de commerce BTS. Titres RNCP + spécialités. Les fiches cursus gardent Caen en mot-clé principal (volume) et Le Havre en secondaire.",
  },
  {
    prefix: "/contact",
    cluster: "of_national",
    primary: "contact organisme de formation Byound",
    secondary: ["contact Byound School Caen", "contact Byound School Le Havre"],
    avoid: [],
    titlePattern: "[mot-clé] | Byound",
    brief: "Page contact : OF national + campus école Caen et Le Havre.",
  },
  {
    prefix: "/",
    cluster: "generic",
    primary: "Byound formation compétences",
    secondary: ["organisme de formation", "école alternance Caen", "école alternance Le Havre"],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound",
    brief: "Accueil : deux univers (School Caen & Le Havre + Business OF). Title avec formation, pas seulement la tagline.",
  },
];

const SORTED = [...RULES].sort((a, b) => b.prefix.length - a.prefix.length);

function normalizePath(path: string) {
  const trimmed = path.trim() || "/";
  if (trimmed === "/") return "/";
  return trimmed.replace(/\/+$/, "") || "/";
}

export function resolveSeoKeywordStrategy(path: string): SeoKeywordStrategy {
  const normalized = normalizePath(path);
  const hit = SORTED.find((rule) => {
    if (rule.prefix === "/") return normalized === "/";
    return normalized === rule.prefix || normalized.startsWith(`${rule.prefix}/`);
  });
  if (hit) return hit;
  const slug = normalized.split("/").filter(Boolean).pop()?.replace(/-/g, " ") ?? "Byound";
  return {
    prefix: normalized,
    cluster: "generic",
    primary: slug,
    secondary: [],
    avoid: AVOID_BTS,
    titlePattern: "[mot-clé] | Byound",
    brief: "Pas de règle dédiée : partir du slug, rester factuel, vouvoiement.",
  };
}

export function effectiveFocusKeyword(path: string, currentKeyword: string) {
  const custom = currentKeyword.trim();
  if (custom) return custom;
  return resolveSeoKeywordStrategy(path).primary;
}

export function seoClusterLabel(cluster: SeoCluster) {
  if (cluster === "cfa_local") return "CFA / école · Caen & Le Havre";
  if (cluster === "of_national") return "Organisme de formation · France";
  if (cluster === "cursus") return "Fiche cursus";
  return "Page générale";
}

export type SeoKeywordTarget = {
  keyword: string;
  cluster: SeoCluster;
  prefix: string;
};

const EXTRA_CFA_TARGETS: SeoKeywordTarget[] = [
  { keyword: "CFA Le Havre", cluster: "cfa_local", prefix: "/ecole" },
  { keyword: "école en alternance Le Havre", cluster: "cfa_local", prefix: "/ecole" },
  { keyword: "formation alternance Le Havre", cluster: "cfa_local", prefix: "/ecole" },
  { keyword: "CFA Caen", cluster: "cfa_local", prefix: "/ecole" },
];

export function listSeoKeywordTargets(): SeoKeywordTarget[] {
  const seen = new Set<string>();
  const out: SeoKeywordTarget[] = [];
  const push = (item: SeoKeywordTarget) => {
    const key = item.keyword.trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push(item);
  };
  for (const rule of RULES) {
    push({ keyword: rule.primary, cluster: rule.cluster, prefix: rule.prefix });
  }
  for (const item of EXTRA_CFA_TARGETS) push(item);
  return out;
}
