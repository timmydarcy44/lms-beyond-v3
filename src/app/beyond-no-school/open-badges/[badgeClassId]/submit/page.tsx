import { BnsPrivateHeader } from "@/components/beyond-no-school/bns-private-header";
import { getServerClient } from "@/lib/supabase/server";
import { BadgeSubmitClient } from "./badge-submit-client";

export default async function OpenBadgeSubmitPage({
  params,
}: {
  params: { badgeClassId: string };
}) {
  const supabase = await getServerClient();
  const { data: { user } } = supabase
    ? await supabase.auth.getUser()
    : { data: { user: null } };
  const auth = user?.id
    ? { userId: user.id, orgId: "", role: "EARNER" }
    : null;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#0b0b10] pb-24 text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_16%_10%,rgba(255,88,61,0.18),transparent_45%),radial-gradient(circle_at_82%_20%,rgba(80,130,255,0.12),transparent_45%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:linear-gradient(180deg,rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:2px_2px]" />

      <BnsPrivateHeader />

      <section className="mx-auto max-w-4xl space-y-8 px-6 pb-20 pt-12 sm:px-12 lg:px-24">
        <BadgeSubmitClient auth={auth} badgeClassId={params.badgeClassId} />
      </section>
    </main>
  );
}
