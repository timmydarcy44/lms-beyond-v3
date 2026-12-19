import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import { loadPublishedPublicExpertPaths } from "@/lib/expert/public-expert-page";
import { byoundSeoCatalog, loadSeoOverrides } from "@/lib/seo/byound-seo";
import { isJessicaContentinMarketingHostname } from "@/lib/tenant/config";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const host = (await headers()).get("host") ?? "";
  if (isJessicaContentinMarketingHostname(host)) {
    const { buildJessicaContentinSitemap } = await import("@/lib/seo/jessica-contentin-sitemap");
    return buildJessicaContentinSitemap();
  }
  const overrides = await loadSeoOverrides();
  const pages = byoundSeoCatalog()
    .filter((item) => overrides.get(item.path)?.noindex !== true)
    .map((item) => ({
      url: `${BYOUND_PUBLIC_ORIGIN}${item.path === "/" ? "/" : item.path}`,
      lastModified: overrides.get(item.path)?.updated_at ? new Date(String(overrides.get(item.path)?.updated_at)) : new Date(),
      changeFrequency: item.path === "/" ? "weekly" : "monthly" as const,
      priority: item.path === "/" ? 1 : 0.7,
    }));
  const experts = (await loadPublishedPublicExpertPaths()).map((slug) => ({
    url: `${BYOUND_PUBLIC_ORIGIN}/experts/${slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));
  return [...pages, ...experts];
}
