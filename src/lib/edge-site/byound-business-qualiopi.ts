/** Pages publiques : partout sauf fiches d’une formation précise. */
export const BYOUND_BUSINESS_QUALIOPI_CERT_HREF = "/qualiopi/certificat-qualiopi-994711-1.pdf";
export const BYOUND_BUSINESS_QUALIOPI_LOGO_SRC = "/brand/qualiopi-processus-certifie-fond-clair.png";

const SCHOOL_FORMATION_LISTINGS = new Set([
  "/formations",
  "/formations/bts",
  "/formations/bachelor",
  "/formations/mastere",
]);

const SCHOOL_SPECIALTY_PREFIX = /^\/ecole\/(ntc|mem|rem|rdc)\//;

function normalizePublicPath(pathname: string): string {
  const raw = String(pathname || "").split("?")[0].replace(/\/+$/, "") || "/";
  if (raw === "/edge-lab") return "/";
  if (raw.startsWith("/edge-lab/")) return raw.slice("/edge-lab".length) || "/";
  return raw;
}

/** Fiche d’une formation précise (catalogue, LMS, cursus école). */
export function isIndividualFormationPublicPath(pathname: string): boolean {
  const path = normalizePublicPath(pathname);
  if (SCHOOL_FORMATION_LISTINGS.has(path)) return false;
  if (path.startsWith("/business/formations/")) return true;
  if (path.startsWith("/former-vos-equipes/")) return true;
  if (path.startsWith("/catalog/formations/")) return true;
  if (path.startsWith("/online/formations/")) return true;
  if (path.startsWith("/edgeonline/formations/")) return true;
  if (path.startsWith("/formations/")) return true;
  if (SCHOOL_SPECIALTY_PREFIX.test(path)) return true;
  return false;
}

export function shouldShowPublicQualiopiSection(pathname: string): boolean {
  const path = normalizePublicPath(pathname);
  if (path === "/experts" || path.startsWith("/experts/")) return false;
  return !isIndividualFormationPublicPath(pathname);
}

/** Le shell premium : l’accueil injecte déjà la section avant son propre footer. */
export function shouldInjectQualiopiInPremiumShell(pathname: string): boolean {
  const path = normalizePublicPath(pathname);
  if (path === "/") return false;
  if (path === "/business/demo") return false;
  return shouldShowPublicQualiopiSection(pathname);
}

/** @deprecated utiliser shouldShowPublicQualiopiSection */
export function isByoundBusinessQualiopiPath(pathname: string): boolean {
  return shouldShowPublicQualiopiSection(pathname);
}

export const BYOUND_BUSINESS_QUALIOPI_FAQ = [
  {
    question: "Qu'est-ce que Qualiopi ?",
    answer:
      "La marque de certification qualité délivrée par l'État aux organismes de formation, après un audit mené par un certificateur indépendant — pour nous, Certifopac.",
  },
  {
    question: "Qu'est-ce que ça change pour vous ?",
    answer:
      "Vos formations Byound Business peuvent être prises en charge par votre OPCO. Nous vous accompagnons dans la demande avec notre pack Byound Ready.",
  },
  {
    question: "Quelles formations sont concernées ?",
    answer:
      "Les actions de formation dispensées par Byound Business, en présentiel comme sur notre LMS.",
  },
] as const;
