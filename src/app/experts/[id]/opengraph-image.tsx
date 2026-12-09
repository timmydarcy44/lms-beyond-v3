import { SHARE_OG_ALT, SHARE_OG_SIZE, expertShareImage } from "@/lib/expert/share-og";
import { loadPublicExpertRecord } from "@/lib/expert/public-expert-page";

export const alt = SHARE_OG_ALT;
export const size = SHARE_OG_SIZE;
export const contentType = "image/png";
export const runtime = "nodejs";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const loaded = await loadPublicExpertRecord(id);
  const name = loaded?.profile.name || "Formateur Byound";
  const headline = loaded?.profile.headline || "Formateur";
  return expertShareImage({
    title: name,
    kicker: headline,
    photoUrl: loaded?.profile.photoUrl,
  });
}
