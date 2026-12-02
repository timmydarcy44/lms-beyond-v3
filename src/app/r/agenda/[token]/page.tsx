import { notFound } from "next/navigation";
import { formatWhenRange } from "@/lib/control/agenda/dates";
import { loadAgendaInviteByToken } from "@/lib/control/agenda/invites";
import { googleTemplateUrl } from "@/lib/control/agenda/invite-ics";
import { AgendaInviteClient } from "@/components/control/agenda/agenda-invite-client";

export const dynamic = "force-dynamic";

export default async function AgendaInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const loaded = await loadAgendaInviteByToken(token);
  if (!loaded) notFound();
  const title = loaded.event.title?.trim() || "Rendez-vous";
  const whenLabel = formatWhenRange(String(loaded.event.starts_at), String(loaded.event.ends_at), loaded.event.all_day === true);
  const location = (loaded.event.visio_url || loaded.event.location_label || "").trim() || "À préciser";
  const googleUrl = googleTemplateUrl({
    title,
    startsAt: String(loaded.event.starts_at),
    endsAt: String(loaded.event.ends_at),
    location,
  });
  return (
    <AgendaInviteClient
      token={token}
      title={title}
      whenLabel={whenLabel}
      location={location}
      guestName={loaded.invite.guest_name || ""}
      message={loaded.invite.message || ""}
      status={loaded.invite.status}
      googleUrl={googleUrl}
    />
  );
}
