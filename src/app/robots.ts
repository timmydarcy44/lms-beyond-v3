import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { BYOUND_PUBLIC_ORIGIN, isByoundMarketingHost } from "@/lib/edge-site/byound-host";
import { isJessicaContentinMarketingHostname } from "@/lib/tenant/config";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = (await headers()).get("host");
  if (isJessicaContentinMarketingHostname(host ?? "")) {
    return {
      rules: { userAgent: "*", allow: "/" },
      sitemap: "https://www.jessicacontentin.fr/sitemap.xml",
      host: "https://www.jessicacontentin.fr",
    };
  }
  if (!isByoundMarketingHost(host)) {
    return { rules: { userAgent: "*", allow: "/" } };
  }
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/dashboard/",
          "/super/",
          "/api/",
          "/login",
          "/doc",
          "/d/",
          "/edge-lab",
          "/edgeonline",
          "/beyond-center",
          "/beyond-no-school",
        ],
      },
      { userAgent: "GPTBot", allow: "/" },
      { userAgent: "PerplexityBot", allow: "/" },
      { userAgent: "ClaudeBot", allow: "/" },
      { userAgent: "Google-Extended", allow: "/" },
    ],
    sitemap: `${BYOUND_PUBLIC_ORIGIN}/sitemap.xml`,
    host: BYOUND_PUBLIC_ORIGIN,
  };
}
