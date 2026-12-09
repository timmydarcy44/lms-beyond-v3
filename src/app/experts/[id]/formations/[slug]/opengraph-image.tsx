import { getApprovedFormationProposal } from "@/lib/expert/formation-proposals";
import { loadPublicExpertRecord } from "@/lib/expert/public-expert-page";
import { SHARE_OG_ALT, SHARE_OG_SIZE, expertShareImage } from "@/lib/expert/share-og";

export const alt = SHARE_OG_ALT;
export const size = SHARE_OG_SIZE;
export const contentType = "image/png";
export const runtime = "nodejs";

export default async function Image({ params }: { params: Promise<{ id: string; slug: string }> }) {
  const { id, slug } = await params;
  const loaded = await loadPublicExpertRecord(id);
  const proposal = loaded ? await getApprovedFormationProposal(loaded.profile.id, slug) : null;
  return expertShareImage({
    title: proposal?.title || "Formation Byound",
    kicker: loaded?.profile.name || "Byound",
    photoUrl: proposal?.coverUrl || loaded?.profile.photoUrl,
  });
}
