import { notFound } from "next/navigation";
import { ExpertReviewForm } from "@/components/expert/expert-review-form";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function PublicExpertReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = getServiceRoleClient();
  if (!db || !/^[a-f0-9]{32,64}$/i.test(token)) notFound();
  const { data } = await db
    .from("expert_review_requests")
    .select("client_name,mission_label,status")
    .eq("token", token)
    .maybeSingle();
  if (!data) notFound();
  return (
    <ExpertReviewForm
      token={token}
      clientName={String(data.client_name ?? "")}
      missionLabel={String(data.mission_label ?? "")}
      alreadyDone={data.status === "completed"}
    />
  );
}
