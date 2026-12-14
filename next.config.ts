import type { NextConfig } from "next";
import { PROGRAMME_SLUG_REDIRECTS } from "./src/lib/jessica-contentin/programmes-catalog";

// next-pwa (CommonJS) — en dev, service worker désactivé pour éviter le cache agressif
// eslint-disable-next-line @typescript-eslint/no-require-imports
const withPWA = require("next-pwa")({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === "development",
});

const nextConfig: NextConfig = {
  output: "standalone",
  env: {
    SKILLS_TRAINING_ENABLED: process.env.SKILLS_TRAINING_ENABLED ?? "false",
  },
  transpilePackages: ["@svg-maps/france.departments"],
  typescript: {
    ignoreBuildErrors: true,
  },
  turbopack: {},
  // unpdf : laisser bundler (worker inliné). pdf-parse / pdfjs restent externes.
  serverExternalPackages: [
    "pdf-parse",
    "pdfjs-dist",
    "canvas",
    "@napi-rs/canvas",
    "node-ical",
    "@sparticuz/chromium",
    "puppeteer-core",
    "puppeteer",
  ],
  outputFileTracingIncludes: {
    "/api/super/saas-quote-requests/*/issue": [
      "./public/brand/logo-byound-noir.png",
      "./public/fonts/Manrope-Regular.ttf",
      "./public/fonts/Manrope-Bold.ttf",
      "./public/fonts/Manrope-ExtraBold.ttf",
    ],
    "/api/super/saas-quote-requests/*/pdf": [
      "./public/brand/logo-byound-noir.png",
      "./public/fonts/Manrope-Regular.ttf",
      "./public/fonts/Manrope-Bold.ttf",
      "./public/fonts/Manrope-ExtraBold.ttf",
    ],
    "/api/dashboard/entreprise/formations/propositions/*/pdf": [
      "./public/brand/logo-byound-blanc.png",
      "./public/brand/logo-byound-noir.png",
    ],
    "/api/super/comptes-clients/*/surmesure/*/pdf": [
      "./public/brand/logo-byound-blanc.png",
      "./public/brand/logo-byound-noir.png",
    ],
    "/api/super/comptes-clients/*/invoices": [
      "./public/brand/logo-byound-blanc.png",
    ],
    "/api/super/comptes-clients/*/invoices/*/pdf": [
      "./public/brand/logo-byound-blanc.png",
    ],
    "/api/dashboard/entreprise/factures/*/pdf": [
      "./public/brand/logo-byound-blanc.png",
    ],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "api.dicebear.com",
      },
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "zmcefidiiqqppowymoqb.supabase.co",
      },
      {
        protocol: "https",
        hostname: "**.supabase.in",
      },
      {
        protocol: "https",
        hostname: "media.istockphoto.com",
      },
      {
        protocol: "https",
        hostname: "www.istockphoto.com",
      },
    ],
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    qualities: [75, 80, 85],
  },
  async redirects() {
    const programmeRedirects = Object.entries(PROGRAMME_SLUG_REDIRECTS).flatMap(([oldSlug, newSlug]) => [
      {
        source: `/programmes/${oldSlug}`,
        destination: `/programmes/${newSlug}`,
        permanent: true,
      },
      {
        source: `/jessica-contentin/programmes/${oldSlug}`,
        destination: `/programmes/${newSlug}`,
        permanent: true,
      },
    ]);

    const trainingRedirects =
      process.env.SKILLS_TRAINING_ENABLED === "true"
        ? []
        : [
            {
              source: "/dashboard/apprenant/skills/entrainement",
              destination: "/dashboard/apprenant/skills",
              statusCode: 301,
            },
          ];

    return [
      ...trainingRedirects,
      ...programmeRedirects,
      {
        source: "/ecole/alternative-bts",
        destination: "/alternative-bts-alternance",
        statusCode: 301,
      },
      {
        source: "/formations/bts",
        destination: "/alternative-bts-alternance",
        statusCode: 301,
      },
      {
        source: "/app-landing/:path*",
        destination: "/:path*",
        permanent: false,
      },
      {
        source: "/badges/:badgeClassId/criteria",
        destination: "/badgeclasses/:badgeClassId/criteria",
        permanent: false,
      },
      {
        source: "/dashboard/salarie/missions",
        destination: "/dashboard/salarie/objectifs",
        statusCode: 301,
      },
      {
        source: "/dashboard/salarie/missions/:id",
        destination: "/dashboard/salarie/objectifs/:id",
        statusCode: 301,
      },
    ];
  },
  async rewrites() {
    const jessicaHosts = ["jessicacontentin.fr", "www.jessicacontentin.fr", "jessica-contentin.fr"] as const;
    const jessicaSeoRewrites = jessicaHosts.flatMap((host) => [
      {
        source: "/sitemap.xml",
        destination: "/jessica-contentin/sitemap.xml",
        has: [{ type: "host" as const, value: host }],
      },
      {
        source: "/robots.txt",
        destination: "/jessica-contentin/robots.txt",
        has: [{ type: "host" as const, value: host }],
      },
    ]);
    const careHosts = ["byoundcare.fr", "www.byoundcare.fr"] as const;
    const careHostRewrites = careHosts.flatMap((host) => [
      { source: "/", destination: "/care", has: [{ type: "host" as const, value: host }] },
      { source: "/praticiens", destination: "/care/praticiens", has: [{ type: "host" as const, value: host }] },
      {
        source: "/praticiens/:path*",
        destination: "/care/praticiens/:path*",
        has: [{ type: "host" as const, value: host }],
      },
      {
        source: "/reserver/:path*",
        destination: "/care/reserver/:path*",
        has: [{ type: "host" as const, value: host }],
      },
      {
        source: "/reservation/:path*",
        destination: "/care/reservation/:path*",
        has: [{ type: "host" as const, value: host }],
      },
      { source: "/sitemap.xml", destination: "/care/sitemap.xml", has: [{ type: "host" as const, value: host }] },
      { source: "/robots.txt", destination: "/care/robots.txt", has: [{ type: "host" as const, value: host }] },
    ]);

    return {
      beforeFiles: careHostRewrites,
      afterFiles: [
        {
          source: "/badges/:assertionId.json",
          destination: "/api/public/credentials/:assertionId",
        },
        ...jessicaSeoRewrites,
        {
          source: "/",
          destination: "/app-landing",
        },
        {
          source:
            "/:path((?!api|super|auth|onboarding|formations|catalog|catalogue|note-app|_next|app-landing|login|dashboard|g|r|favicon.ico|favicon-16x16.png|favicon-32x32.png|apple-touch-icon.png|apple-icon.png|icon.png|icon.svg|icons|manifest.json|manifest-edge.json|robots.txt|sitemap.xml|llms.txt|programmes|specialites|jessica-contentin|consultations|a-propos|orientation|postuler|edge-lab|edgeonline|parcours-guide|parcours|entreprises|experts|tarifs|edge-online|online|ressources|blog|inscription|mon-compte|panier|confirmer|forgot-password|reset-password|register|prix|pricing|tarif|for-education|unauthorized|soft-skills|disc|idmc|q|a|ready|care-test|byound-tests|p|pj|badgeclasses|badges|issuers|\.well-known|wallet|mos|offres|ecole|alternative-bts|financer-ma-formation|tuteur|care|praticiens|reserver|reservation|rdv|dev).*)",
          destination: "/app-landing/:path",
        },
      ],
    };
  },
};

export default withPWA(nextConfig);
