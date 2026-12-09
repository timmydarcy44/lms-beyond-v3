import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { isSuperAdminEmailAllowlisted } from "@/lib/auth/super-admin-email-allowlist";
import { getSession } from "@/lib/auth/session";
import { BYOUND_PUBLIC_ORIGIN } from "@/lib/edge-site/byound-host";
import { loadPublicAvailability } from "@/lib/expert/public-availability";
import { loadPublicExpertRecord } from "@/lib/expert/public-expert-page";
import { PublicExpertPageView } from "@/components/expert/public-expert-page-view";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const loaded = await loadPublicExpertRecord(id);
  if (!loaded || loaded.redirectSlug) {
    return { title: "Expert Byound", robots: { index: false, follow: false } };
  }
  const profile = loaded.profile;
  if (!profile.published) {
    return { title: profile.name, robots: { index: false, follow: false } };
  }
  const title = [profile.name, profile.headline].filter(Boolean).join(" · ");
  const description = profile.tagline || profile.bio.slice(0, 160);
  const url = `${BYOUND_PUBLIC_ORIGIN}/experts/${profile.publicSlug || profile.id}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "profile",
      images: profile.photoUrl ? [{ url: profile.photoUrl }] : undefined,
    },
    robots: { index: true, follow: true },
  };
}

export default async function PublicExpertPage({ params }: Params) {
  const { id } = await params;
  const loaded = await loadPublicExpertRecord(id);
  if (!loaded) notFound();
  if (loaded.redirectSlug) permanentRedirect(`/experts/${loaded.redirectSlug}`);

  const profile = loaded.profile;
  const session = await getSession();
  const isOwner = Boolean(session?.id && session.id === profile.id);
  const isStaff = isSuperAdminEmailAllowlisted(session?.email);
  const canPreview = isOwner || isStaff;

  if (!profile.published && !canPreview) notFound();

  const initials = profile.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const months = await loadPublicAvailability(profile.id).catch(() => []);
  const jsonLd = profile.published
    ? {
        "@context": "https://schema.org",
        "@type": "Person",
        name: profile.name,
        jobTitle: profile.headline || undefined,
        description: profile.tagline || profile.bio || undefined,
        image: profile.photoUrl || undefined,
        url: `${BYOUND_PUBLIC_ORIGIN}/experts/${profile.publicSlug || profile.id}`,
      }
    : null;

  return (
    <EdgePremiumShell overlayNav={false} showTopBar={false}>
      {jsonLd ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} /> : null}
      <PublicExpertPageView profile={profile} initials={initials} months={months} />
    </EdgePremiumShell>
  );
}
