/** Pages publiques Byound Business (hors école, Nevo, plateforme). */
export const BYOUND_BUSINESS_QUALIOPI_CERT_HREF = "/qualiopi/certificat-qualiopi-994711-1.pdf";
export const BYOUND_BUSINESS_QUALIOPI_LOGO_SRC = "/brand/qualiopi-processus-certifie-fond-clair.png";

function normalizePublicPath(pathname: string): string {
  const raw = String(pathname || "").split("?")[0].replace(/\/+$/, "") || "/";
  if (raw === "/edge-lab") return "/";
  if (raw.startsWith("/edge-lab/")) return raw.slice("/edge-lab".length) || "/";
  return raw;
}

export function isByoundBusinessQualiopiPath(pathname: string): boolean {
  const path = normalizePublicPath(pathname);
  if (path === "/business" || path.startsWith("/business/")) {
    if (path === "/business/gestion-competences" || path.startsWith("/business/gestion-competences/")) {
      return false;
    }
    return true;
  }
  return false;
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
