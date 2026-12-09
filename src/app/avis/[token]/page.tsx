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
    <main className="min-h-screen bg-[#050505] px-4 py-16 text-white">
      <div className="mx-auto max-w-lg">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-white/45">Byound</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-[-0.04em]">Votre avis</h1>
        <p className="mt-2 text-sm text-white/60">
          {data.client_name}
          {data.mission_label ? ` · ${data.mission_label}` : ""}
        </p>
        {data.status === "completed" ? (
          <p className="mt-8 rounded-3xl bg-white/8 px-5 py-4 text-sm">Merci, votre avis a bien été transmis à Byound.</p>
        ) : (
          <ExpertReviewForm token={token} />
        )}
      </div>
    </main>
  );
}
