import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";

import { EdgeTrainingDetailPage } from "@/components/edge-site/business/edge-training-detail-page";
import { EdgePremiumShell } from "@/components/edge-site/premium/edge-premium-shell";
import { isSuperAdminEmailAllowlisted } from "@/lib/auth/super-admin-email-allowlist";
import { getSession } from "@/lib/auth/session";
import { getApprovedFormationProposal } from "@/lib/expert/formation-proposals";
import { loadPublicExpertRecord } from "@/lib/expert/public-expert-page";
import { absolutePublicUrl, publicShareMetadata } from "@/lib/expert/public-share-meta";
import { expertFormationPublicPath, proposalToTrainingCourse } from "@/lib/expert/proposal-to-course";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string; slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id, slug } = await params;
  const loaded = await loadPublicExpertRecord(id);
  if (!loaded || loaded.redirectSlug) return { title: "Formation Byound" };
  const proposal = await getApprovedFormationProposal(loaded.profile.id, slug);
  if (!proposal) return { title: "Formation Byound", robots: { index: false, follow: false } };
  const path = expertFormationPublicPath(loaded.profile.publicSlug || loaded.profile.id, proposal);
  return publicShareMetadata({
    title: `${proposal.title} · ${loaded.profile.name}`,
    description: proposal.presentation || `Formation Byound animée par ${loaded.profile.name}.`,
    url: path,
    image: proposal.coverUrl || loaded.profile.photoUrl,
    type: "article",
    index: loaded.profile.published,
  });
}

export default async function ExpertFormationPage({ params }: Params) {
  const { id, slug } = await params;
  const loaded = await loadPublicExpertRecord(id);
  if (!loaded) notFound();
  if (loaded.redirectSlug) permanentRedirect(`/experts/${loaded.redirectSlug}/formations/${slug}`);

  const profile = loaded.profile;
  const session = await getSession();
  const canPreview =
    Boolean(session?.id && session.id === profile.id) || isSuperAdminEmailAllowlisted(session?.email);
  if (!profile.published && !canPreview) notFound();

  const proposal = await getApprovedFormationProposal(profile.id, slug);
  if (!proposal) notFound();
  if (proposal.publicSlug && proposal.publicSlug !== slug) {
    permanentRedirect(expertFormationPublicPath(profile.publicSlug || profile.id, proposal));
  }

  const course = proposalToTrainingCourse({
    proposal,
    expert: {
      id: profile.id,
      name: profile.name,
      firstName: profile.firstName,
      lastName: profile.lastName,
      headline: profile.headline,
      photoUrl: profile.photoUrl,
    },
  });

  const path = expertFormationPublicPath(profile.publicSlug || profile.id, proposal);
  const shareUrl = absolutePublicUrl(path) || path;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.short_description ?? undefined,
    provider: { "@type": "Organization", name: "Byound" },
    instructor: { "@type": "Person", name: profile.name },
    url: shareUrl,
    image: proposal.coverUrl || undefined,
  };

  return (
    <EdgePremiumShell overlayNav={false} showTopBar={false}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <EdgeTrainingDetailPage
        course={course}
        backHref={`/experts/${profile.publicSlug || profile.id}`}
        backLabel={`Retour à ${profile.name}`}
        shareUrl={shareUrl}
      />
    </EdgePremiumShell>
  );
}
