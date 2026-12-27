import { getCareListingSettings } from "@/app/dashboard/expert/space-actions";
import { AgendaView, type AgendaPatient } from "@/components/expert/space/agenda-view";
import { getSession } from "@/lib/auth/session";
import { resolveCareExpertId } from "@/lib/expert/care-auth";
import { loadExpertSpace } from "@/lib/expert/space-server";
import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function PraticienAgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string }>;
}) {
  const { client } = await searchParams;
  const space = await loadExpertSpace();
  const listing = await getCareListingSettings();
  const session = await getSession();
  const db = getServiceRoleClient();
  let patients: AgendaPatient[] = [];
  if (session?.id && db) {
    const expertId = (await resolveCareExpertId(session.id, session.email)) ?? session.id;
    const listed = await db
      .from("expert_care_clients")
      .select("id,first_name,last_name,email")
      .in("expert_id", [...new Set([session.id, expertId])])
      .order("created_at", { ascending: false });
    if (!listed.error) patients = (listed.data ?? []) as AgendaPatient[];
  }

  return (
    <AgendaView
      slots={space.slots}
      format={space.format}
      noticeHours={space.noticeHours}
      patients={patients}
      presetClientId={client || null}
      variant="praticien"
      sessionDurationMin={space.sessionDurationMin}
      bufferMin={space.bufferMin}
      cabinetAddress={[listing?.address, listing?.city].filter(Boolean).join(", ")}
    />
  );
}
