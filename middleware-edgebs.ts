import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  BYOUND_PUBLIC_ORIGIN,
  bareHostname,
  isByoundCanonicalHost,
  isByoundMarketingHost,
} from "@/lib/edge-site/byound-host";

/** Préfixe interne Next.js — ne pas confondre avec les URLs publiques edgebs.fr. */
export const EDGE_LAB_PREFIX = "/edge-lab";

/** Chemins historiques + marketing (sans /formations* → catalogue edgeonline). */
const EDGE_BS_PUBLIC_PREFIXES: readonly string[] = [
  "/parcours",
  "/edge-online",
  "/online",
  "/entreprises",
  "/tarifs",
  "/orientation",
  "/votre-orientation",
  "/postuler",
  "/apprenants",
  "/alternance",
  "/admissions",
  "/financement",
  "/financer-ma-formation",
  "/vie-etudiante",
  "/certifications",
  "/business",
  "/formateurs-experts",
  "/a-propos",
  "/notre-mission",
  "/ressources",
  "/blog",
  "/guides",
  "/webinaires",
  "/contact",
  "/alternative-bts-alternance",
  "/alternative-bts-ndrc",
  "/alternative-bts-mco",
  "/alternative-bts-gpme",
  "/formations",
  "/formations/bts",
  "/formations/bachelor",
  "/formations/mastere",
  "/ecole",
];

/** Landings école : ne pas les réécrire vers le catalogue LMS. */
export const SCHOOL_FORMATION_PATHS = new Set([
  "/formations",
  "/formations/bts",
  "/formations/bachelor",
  "/formations/mastere",
]);

const PUBLIC_REDIRECTS: Record<string, string> = {
  "/formations/master": "/formations/mastere",
  "/business/competences": "/business/gestion-competences",
  "/edge-online": "/online",
  "/edge-lab/edge-online": "/online",
  "/edgeonline": "/online",
};

const STATIC_FILE_RE = /\.(png|jpe?g|webp|svg|ico|pdf|gif|css|js|mjs|woff2?|ttf|eot|map)$/i;

export function isEdgeBsHostname(host: string): boolean {
  return isByoundMarketingHost(host);
}

export function shouldSkipEdgeBsMiddleware(pathname: string): boolean {
  if (!pathname) return true;
  if (pathname.startsWith("/_next")) return true;
  if (pathname.startsWith("/api")) return true;
  if (pathname.startsWith("/q/") || pathname === "/q") return true;
  if (pathname === "/r" || pathname.startsWith("/r/")) return true;
  if (pathname.startsWith("/super")) return true;
  if (pathname === "/recruter-un-alternant" || pathname.startsWith("/recruter-un-alternant/")) return true;
  if (pathname === "/positionnement" || pathname.startsWith("/positionnement/")) return true;
  if (pathname === "/experts" || pathname.startsWith("/experts/")) return true;
  // Espace référente (hors marketing edge-lab) — ne pas réécrire vers /edge-lab.
  if (pathname === "/handicap" || pathname.startsWith("/handicap/")) return true;
  // Lien public de consentement handicap (JWT).
  if (pathname === "/consentement-handicap" || pathname.startsWith("/consentement-handicap/")) {
    return true;
  }
  if (pathname === "/favicon.ico" || pathname === "/icon.svg") return true;
  if (pathname === "/favicon-16x16.png" || pathname === "/favicon-32x32.png") return true;
  if (pathname === "/apple-touch-icon.png" || pathname === "/apple-icon.png" || pathname === "/icon.png") {
    return true;
  }
  if (pathname.startsWith("/icons/")) return true;
  if (pathname === "/robots.txt") return true;
  if (pathname === "/sitemap.xml") return true;
  if (pathname === "/llms.txt") return true;
  if (/^\/google[0-9a-f]+\.html$/i.test(pathname)) return true;
  if (STATIC_FILE_RE.test(pathname)) return true;
  return false;
}

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isEdgeBsMarketingPath(pathname: string): boolean {
  return EDGE_BS_PUBLIC_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

export function isSchoolFormationsPath(pathname: string): boolean {
  return SCHOOL_FORMATION_PATHS.has(pathname);
}

/** `/edgeonline/formations/slug` → `/formations/slug` (URL publique unique). */
export function catalogPathFromEdgeOnlinePrefix(pathname: string): string | null {
  if (pathname === "/edgeonline/formations" || pathname === "/edgeonline/formations/") {
    return "/formations";
  }
  if (pathname.startsWith("/edgeonline/formations/")) {
    return `/formations/${pathname.slice("/edgeonline/formations/".length)}`;
  }
  return null;
}

function isEdgeBsOnlineCatalogPath(pathname: string): boolean {
  if (isSchoolFormationsPath(pathname)) return false;
  return (
    pathname === "/edgeonline" ||
    pathname.startsWith("/edgeonline/") ||
    pathname.startsWith("/formations/")
  );
}

function canonicalPublicPath(pathname: string): string {
  const marketing = edgeLabToCleanPath(pathname);
  if (marketing) return marketing;
  if (pathname === EDGE_LAB_PREFIX || pathname === `${EDGE_LAB_PREFIX}/`) return "/";
  if (pathname.startsWith(`${EDGE_LAB_PREFIX}/`)) return pathname.slice(EDGE_LAB_PREFIX.length) || "/";
  return pathname;
}

/** /edge-lab/foo → /foo si foo est une route marketing publique (pas les assets). */
export function edgeLabToCleanPath(pathname: string): string | null {
  if (!pathname.startsWith(`${EDGE_LAB_PREFIX}/`)) return null;
  if (STATIC_FILE_RE.test(pathname)) return null;
  const stripped = pathname.slice(EDGE_LAB_PREFIX.length);
  if (!stripped || stripped === "/") return "/";
  if (!isEdgeBsMarketingPath(stripped)) return null;
  return stripped;
}

/**
 * Routage edgebs.fr : redirects propres + rewrites internes.
 * Retourne null si aucune règle ne s'applique.
 */
export function handleEdgeBsRouting(request: NextRequest): NextResponse | null {
  const url = request.nextUrl;
  const pathname = url.pathname;
  const host = request.headers.get("host") ?? "";

  const bare = bareHostname(host);
  const keepOnLegacyHost = pathname.startsWith("/api") || pathname.startsWith("/_next") || STATIC_FILE_RE.test(pathname);
  if (!keepOnLegacyHost && (bare === "edgebs.fr" || (bare === "byound.fr" && !isByoundCanonicalHost(host)))) {
    const clean = canonicalPublicPath(pathname);
    return NextResponse.redirect(new URL(`${clean}${url.search}`, BYOUND_PUBLIC_ORIGIN), 301);
  }

  if (shouldSkipEdgeBsMiddleware(pathname)) {
    return null;
  }

  const alias = PUBLIC_REDIRECTS[pathname];
  if (alias) {
    return NextResponse.redirect(new URL(`${alias}${url.search}`, request.url), 301);
  }

  const fromEdgeOnlineCatalog = catalogPathFromEdgeOnlinePrefix(pathname);
  if (fromEdgeOnlineCatalog) {
    return NextResponse.redirect(new URL(`${fromEdgeOnlineCatalog}${url.search}`, request.url), 301);
  }

  if (pathname === "/edgeonline" || pathname.startsWith("/edgeonline/")) {
    const dest = pathname.replace(/^\/edgeonline\/?/, "/online").replace(/\/$/, "") || "/online";
    return NextResponse.redirect(new URL(`${dest}${url.search}`, request.url), 301);
  }

  if (pathname === EDGE_LAB_PREFIX || pathname === `${EDGE_LAB_PREFIX}/`) {
    return NextResponse.redirect(new URL(`/${url.search}`, request.url), 301);
  }

  const cleanTarget = edgeLabToCleanPath(pathname);
  if (cleanTarget) {
    return NextResponse.redirect(new URL(`${cleanTarget}${url.search}`, request.url), 301);
  }

  if (isEdgeBsOnlineCatalogPath(pathname)) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-url-pathname", pathname);
    requestHeaders.set("x-org-slug", "edgelab");
    requestHeaders.set("x-site-tenant", "edgeonline");

    const rewriteUrl = url.clone();
    if (pathname === "/edgeonline" || pathname.startsWith("/edgeonline/")) {
      rewriteUrl.pathname = pathname;
    } else {
      rewriteUrl.pathname = `/edgeonline${pathname}`.replace(/\/{2,}/g, "/");
    }
    return NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } });
  }

  if (pathname === "/" || isEdgeBsMarketingPath(pathname)) {
    const rewriteUrl = url.clone();
    rewriteUrl.pathname = pathname === "/" ? EDGE_LAB_PREFIX : `${EDGE_LAB_PREFIX}${pathname}`;
    return NextResponse.rewrite(rewriteUrl);
  }

  return null;
}
