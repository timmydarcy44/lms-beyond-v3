import { sanitizeSpaceHref } from "@/lib/auth/welcome-space";

const SPACE_PRIORITY = [
  "/super",
  "/dashboard/entreprise",
  "/dashboard/praticien",
  "/dashboard/expert",
  "/dashboard/formateur",
  "/dashboard/ecole",
  "/dashboard/tuteur",
  "/dashboard/salarie",
  "/dashboard/patient",
  "/dashboard/apprenant",
  "/dashboard/student/learning",
  "/dashboard/club",
  "/dashboard/partenaire",
] as const;

export function spaceRootOf(path: string | null | undefined): string | null {
  const value = String(path ?? "").trim().split("?")[0];
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.startsWith("/super")) return "/super";
  return sanitizeSpaceHref(value);
}

export function userCanAccessPath(hrefs: string[], path: string | null | undefined): boolean {
  const root = spaceRootOf(path);
  if (!root || root === "/dashboard") return false;
  return hrefs.includes(root);
}

const COLLAB_SPACE_ROOTS = new Set(["/dashboard/salarie", "/dashboard/apprenant"]);

export function isCollaboratorLoginDestination(roleDestination: string | null): boolean {
  const root = spaceRootOf(roleDestination);
  return Boolean(root && COLLAB_SPACE_ROOTS.has(root));
}

/** RH + collaborateur sur le même email : l’espace entreprise gagne à la connexion. */
export function entrepriseWinsOverCollaborator(roleDestination: string | null, hrefs: string[]): boolean {
  if (!hrefs.includes("/dashboard/entreprise")) return false;
  const root = spaceRootOf(roleDestination);
  return !root || COLLAB_SPACE_ROOTS.has(root);
}

/**
 * Destination post-login.
 * Le rôle profil gagne, sauf salarié/apprenant si l’espace entreprise est aussi disponible.
 * `next` et le cookie dernier espace ne s’appliquent que s’il n’y a pas de rôle connu.
 */
export function pickPostLoginDestination(input: {
  roleDestination: string | null;
  hrefs: string[];
  requested?: string | null;
  lastUsed?: string | null;
  isSuperAdmin?: boolean;
}): string | null {
  const hrefs = [...new Set(input.hrefs.filter(Boolean))];
  const role = String(input.roleDestination ?? "").trim() || null;

  if (entrepriseWinsOverCollaborator(role, hrefs)) {
    return "/dashboard/entreprise";
  }

  if (role) return role;

  const requestedRoot = spaceRootOf(input.requested);
  if (requestedRoot && hrefs.includes(requestedRoot)) {
    if (String(input.requested).includes("profil-comportemental") && requestedRoot === "/dashboard/apprenant") {
      return "/dashboard/apprenant/profil-comportemental";
    }
    return requestedRoot;
  }

  const lastRoot = spaceRootOf(input.lastUsed);
  if (lastRoot && hrefs.includes(lastRoot)) return lastRoot;

  if (input.isSuperAdmin) return "/super";

  for (const href of SPACE_PRIORITY) {
    if (hrefs.includes(href)) return href;
  }
  return hrefs[0] ?? null;
}
