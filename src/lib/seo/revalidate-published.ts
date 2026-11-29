import { revalidatePath } from "next/cache";

/** Les pages marketing vivent sous /edge-lab et sont réécrites vers /business, /ecole, etc. */
export function edgeLabPathForPublic(path: string) {
  if (path === "/" || path === "") return "/edge-lab";
  return path.startsWith("/edge-lab") ? path : `/edge-lab${path}`;
}

export function revalidatePublishedSeo(path: string) {
  const publicPath = path === "/" ? "/" : path;
  const labPath = edgeLabPathForPublic(path);
  revalidatePath(publicPath);
  revalidatePath(labPath);
  revalidatePath(publicPath, "layout");
  revalidatePath(labPath, "layout");
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  revalidatePath("/robots.txt");
}
