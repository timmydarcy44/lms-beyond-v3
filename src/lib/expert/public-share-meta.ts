import type { Metadata } from "next";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";

export function absolutePublicUrl(value: string | null | undefined) {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;
  return `${BYOUND_PUBLIC_ORIGIN}${raw.startsWith("/") ? raw : `/${raw}`}`;
}

export function publicShareMetadata(input: {
  title: string;
  description: string;
  url: string;
  image?: string | null;
  type?: "website" | "profile" | "article";
  index?: boolean;
}): Metadata {
  const url = absolutePublicUrl(input.url) || input.url;
  const image = absolutePublicUrl(input.image);
  const description = input.description.slice(0, 200);
  const images = image ? [{ url: image, alt: input.title, width: 1200, height: 630 }] : undefined;
  return {
    title: input.title,
    description,
    alternates: { canonical: url },
    robots: { index: input.index !== false, follow: input.index !== false },
    openGraph: {
      title: input.title,
      description,
      url,
      siteName: "Byound",
      locale: "fr_FR",
      type: input.type ?? "website",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export function linkedinShareHref(url: string) {
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(absolutePublicUrl(url) || url)}`;
}
