import type { SupabaseClient } from "@supabase/supabase-js";
import { decryptCareClientNotes } from "@/lib/care/client-notes-crypto";
import { appointmentReason } from "@/lib/care/appointment-label";
import { parseClientKind, type ClientFicheHistory, type ClientFicheSession } from "@/lib/care/client-fiche-model";
import { slotClientIdFromRule, slotMotifFromRule, slotStatusFromRule } from "@/lib/expert/space-model";
import { careTestTitle } from "@/lib/expert/care-result-view";

const SELECT_FULL =
  "id,first_name,last_name,email,phone,address_line,postal_code,city,follow_up,child_one_first_name,child_one_last_name,child_two_first_name,child_two_last_name,notes,created_at,archived_at,client_kind,space_invite_sent_at,space_invite_used_at,no_show_count,external_ref,gender,birth_date,email_2,phone_2,country,provenance,communication,last_reason,last_place,appointments_done,appointments_upcoming,cancellations_pro,cancellations_patient,last_appointment_at,next_appointment_at,waitlisted,care_started_at,blacklisted_at";
const SELECT_BASIC =
  "id,first_name,last_name,email,phone,address_line,postal_code,city,follow_up,child_one_first_name,child_one_last_name,child_two_first_name,child_two_last_name,notes,created_at";

function durationMin(startsAt: string, endsAt: string) {
  const ms = new Date(endsAt).getTime() - new Date(startsAt).getTime();
  return Math.max(15, Math.round(ms / 60000));
}

function asFormat(value: unknown): "visio" | "cabinet" {
  return value === "cabinet" || value === "presentiel" ? "cabinet" : "visio";
}

export async function loadClientFiche(db: SupabaseClient, expertId: string, clientId: string) {
  let clientQuery = await db.from("expert_care_clients").select(SELECT_FULL).eq("id", clientId).eq("expert_id", expertId).maybeSingle();
  if (clientQuery.error) {
    clientQuery = await db.from("expert_care_clients").select(SELECT_BASIC).eq("id", clientId).eq("expert_id", expertId).maybeSingle();
  }
  if (clientQuery.error) return { error: clientQuery.error.message, status: 500 as const };
  if (!clientQuery.data) return { error: "Membre introuvable", status: 404 as const };

  const row = clientQuery.data as Record<string, unknown>;
  const email = String(row.email ?? "");
  const [
    responses,
    invites,
    invoices,
    slots,
    bookings,
    services,
    profile,
    reports,
  ] = await Promise.all([
    db
      .from("expert_care_responses")
      .select("id,test_slug,score,score_label,synthesis,answers,submitted_at")
      .eq("expert_id", expertId)
      .eq("client_id", clientId)
      .order("submitted_at", { ascending: false }),
    db
      .from("expert_care_invites")
      .select("id,test_slug,sent_at,opened_at,completed_at,created_at")
      .eq("expert_id", expertId)
      .eq("client_id", clientId)
      .order("created_at", { ascending: false }),
    db
      .from("expert_care_invoices")
      .select("id,amount_cents,designation,status,sent_at,created_at,document_name")
      .eq("expert_id", expertId)
      .eq("client_id", clientId)
      .order("created_at", { ascending: false }),
    db
      .from("expert_slots")
      .select("id,starts_at,ends_at,format,location,recurrence_rule,booking_id")
      .eq("expert_id", expertId),
    db
      .from("care_bookings")
      .select("id,starts_at,ends_at,format,status,client_email,access_token,service_id")
      .eq("expert_id", expertId)
      .ilike("client_email", email)
      .in("status", ["confirmed", "completed"]),
    db.from("care_services").select("id,name,price_cents").eq("expert_id", expertId).eq("active", true),
    db.from("profiles").select("id").ilike("email", email.replace(/[%_]/g, "")).limit(1),
    db.from("expert_care_session_reports").select("source_id,report,no_show,starts_at").eq("expert_id", expertId).eq("client_id", clientId),
  ]);

  const serviceName = new Map((services.data ?? []).map((item) => [String(item.id), String(item.name ?? "Séance")]));
  const defaultCents = (services.data ?? []).map((item) => Number(item.price_cents) || 0).find((cents) => cents > 0) ?? 0;
  const reportBySource = new Map(
    ((reports.error ? [] : reports.data) ?? []).map((item) => [
      String(item.source_id),
      { report: String(item.report ?? ""), noShow: item.no_show === true },
    ]),
  );

  const attachReport = (
    session: Omit<ClientFicheSession, "reason" | "report" | "noShow" | "status"> & { status: ClientFicheSession["status"] },
  ): Omit<ClientFicheSession, "reason"> => {
    const found = reportBySource.get(session.sourceId);
    const noShow = found?.noShow === true;
    return {
      ...session,
      report: found?.report ?? "",
      noShow,
      status: session.status === "annulee" ? "annulee" : noShow ? "absent" : session.status,
    };
  };

  const fromSlots: Omit<ClientFicheSession, "reason">[] = ((slots.data ?? []) as Array<Record<string, unknown>>)
    .filter((slot) => slotClientIdFromRule(slot.recurrence_rule) === clientId)
    .map((slot) => {
      const startsAt = String(slot.starts_at);
      const endsAt = String(slot.ends_at);
      const past = new Date(endsAt).getTime() < Date.now();
      const sourceId = String(slot.booking_id ?? slot.id);
      const importStatus = slotStatusFromRule(slot.recurrence_rule);
      const cancelled = importStatus?.startsWith("annule") === true;
      const absent = importStatus === "absent";
      return attachReport({
        id: String(slot.id),
        sourceId,
        startsAt,
        endsAt,
        durationMin: durationMin(startsAt, endsAt),
        format: asFormat(slot.format),
        location: String(slot.location ?? ""),
        prestation: slotMotifFromRule(slot.recurrence_rule),
        visioUrl: null,
        status: cancelled ? "annulee" : absent ? "absent" : past ? "realisee" : "planifiee",
      });
    });

  const fromBookings: Omit<ClientFicheSession, "reason">[] = ((bookings.data ?? []) as Array<Record<string, unknown>>).map((item) => {
    const startsAt = String(item.starts_at);
    const endsAt = String(item.ends_at);
    const past = new Date(endsAt).getTime() < Date.now() || item.status === "completed";
    const token = item.access_token ? String(item.access_token) : "";
    const sourceId = String(item.id);
    return attachReport({
      id: `book:${item.id}`,
      sourceId,
      startsAt,
      endsAt,
      durationMin: durationMin(startsAt, endsAt),
      format: asFormat(item.format),
      location: asFormat(item.format) === "visio" ? "Visio" : "Cabinet",
      prestation: serviceName.get(String(item.service_id)) ?? null,
      visioUrl: asFormat(item.format) === "visio" && token ? `/care/reservation/${item.id}?token=${encodeURIComponent(token)}` : null,
      status: past ? "realisee" : "planifiee",
    });
  });

  const sessions: ClientFicheSession[] = [...fromSlots, ...fromBookings]
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .map((session, index) => ({
      ...session,
      reason: appointmentReason({ serviceName: session.prestation, priorCount: index }),
    }));
  const upcoming = sessions.find((item) => item.status === "planifiee" && new Date(item.startsAt).getTime() >= Date.now() - 15 * 60 * 1000) ?? null;
  const done = sessions.filter((item) => item.status === "realisee");
  const invoiceCount = invoices.data?.length ?? 0;
  const unbilled = Math.max(0, done.length - invoiceCount);

  const followed =
    [row.child_one_first_name, row.child_two_first_name].map((part) => String(part ?? "").trim()).filter(Boolean)[0] ?? null;

  const history: ClientFicheHistory[] = [];
  history.push({
    id: "created",
    at: String(row.created_at ?? new Date().toISOString()),
    title: "Fiche client créée",
    detail: "Ajoutée par vous",
    tone: "green",
  });
  for (const invite of invites.data ?? []) {
    history.push({
      id: `invite-${invite.id}`,
      at: String(invite.sent_at ?? invite.created_at),
      title: "Test envoyé",
      detail: careTestTitle(String(invite.test_slug)),
      tone: "muted",
    });
    if (invite.completed_at) {
      history.push({
        id: `done-${invite.id}`,
        at: String(invite.completed_at),
        title: "Test complété",
        detail: careTestTitle(String(invite.test_slug)),
        tone: "green",
      });
    }
  }
  for (const session of sessions) {
    history.push({
      id: `sess-${session.id}`,
      at: session.startsAt,
      title: session.status === "realisee" ? "Séance réalisée" : "Séance planifiée",
      detail: [session.prestation, session.format === "visio" ? "Visio" : "Cabinet"].filter(Boolean).join(" · "),
      tone: "pink",
    });
  }
  for (const invoice of invoices.data ?? []) {
    history.push({
      id: `inv-${invoice.id}`,
      at: String(invoice.sent_at ?? invoice.created_at),
      title: "Facture",
      detail: String(invoice.designation ?? "Facture"),
      tone: "muted",
    });
  }
  history.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  const connected = Boolean(profile.data?.[0]?.id);
  const invitedAt = row.space_invite_sent_at ? String(row.space_invite_sent_at) : null;
  const spaceStatus = connected ? "connected" : invitedAt ? "invited" : "offline";

  return {
    error: responses.error?.message || invites.error?.message || invoices.error?.message || null,
    status: 200 as const,
    payload: {
      client: {
        id: String(row.id),
        first_name: String(row.first_name ?? ""),
        last_name: String(row.last_name ?? ""),
        email,
        phone: row.phone ? String(row.phone) : null,
        address_line: row.address_line ? String(row.address_line) : null,
        postal_code: row.postal_code ? String(row.postal_code) : null,
        city: row.city ? String(row.city) : null,
        follow_up: row.follow_up ? String(row.follow_up) : "self",
        child_one_first_name: row.child_one_first_name ? String(row.child_one_first_name) : null,
        child_one_last_name: row.child_one_last_name ? String(row.child_one_last_name) : null,
        child_two_first_name: row.child_two_first_name ? String(row.child_two_first_name) : null,
        child_two_last_name: row.child_two_last_name ? String(row.child_two_last_name) : null,
        notes: decryptCareClientNotes(row.notes ? String(row.notes) : ""),
        created_at: String(row.created_at ?? ""),
        archived_at: row.archived_at ? String(row.archived_at) : null,
        client_kind: parseClientKind(row.client_kind, row.follow_up ? String(row.follow_up) : null),
        followed_first_name: followed,
        no_show_count: Number(row.no_show_count) || 0,
        gender: row.gender ? String(row.gender) : null,
        birth_date: row.birth_date ? String(row.birth_date).slice(0, 10) : null,
        email_2: row.email_2 ? String(row.email_2) : null,
        phone_2: row.phone_2 ? String(row.phone_2) : null,
        country: row.country ? String(row.country) : null,
        provenance: row.provenance ? String(row.provenance) : null,
        communication: row.communication ? String(row.communication) : null,
        last_reason: row.last_reason ? String(row.last_reason) : null,
        last_place: row.last_place ? String(row.last_place) : null,
        appointments_done: Number(row.appointments_done) || 0,
        appointments_upcoming: Number(row.appointments_upcoming) || 0,
        cancellations_pro: Number(row.cancellations_pro) || 0,
        cancellations_patient: Number(row.cancellations_patient) || 0,
        last_appointment_at: row.last_appointment_at ? String(row.last_appointment_at) : null,
        next_appointment_at: row.next_appointment_at ? String(row.next_appointment_at) : null,
        waitlisted: row.waitlisted === true,
        care_started_at: row.care_started_at ? String(row.care_started_at).slice(0, 10) : null,
        blacklisted_at: row.blacklisted_at ? String(row.blacklisted_at) : null,
      },
      responses: responses.data ?? [],
      invites: invites.data ?? [],
      invoices: invoices.data ?? [],
      sessions,
      upcoming,
      stats: {
        sessionsDone: Math.max(done.length, Number(row.appointments_done) || 0),
        testsDone: responses.data?.length ?? 0,
        toInvoiceCents: unbilled * defaultCents,
      },
      space: {
        status: spaceStatus as "offline" | "invited" | "connected",
        invitedAt,
      },
      history: history.slice(0, 20),
    },
  };
}
