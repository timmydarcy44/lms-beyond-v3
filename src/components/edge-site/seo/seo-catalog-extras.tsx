import { headers } from "next/headers";

import { SeoOnPageBlock } from "@/components/edge-site/seo/seo-on-page-block";
import { isByoundSeoPath } from "@/lib/seo/catalog";

function publicPathFromHeaders(pathname: string) {
  let path = pathname.trim() || "/";
  if (path.startsWith("/edge-lab")) path = path.slice("/edge-lab".length) || "/";
  if (path.length > 1) path = path.replace(/\/+$/, "");
  return path || "/";
}

export async function SeoCatalogExtras() {
  const pathname = (await headers()).get("x-url-pathname") || "/";
  const path = publicPathFromHeaders(pathname);
  if (!isByoundSeoPath(path)) return null;
  if (path.startsWith("/alternative-bts")) return null;
  return <SeoOnPageBlock path={path} includeJsonLd />;
}
