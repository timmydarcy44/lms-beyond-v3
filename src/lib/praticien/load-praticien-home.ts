import { getSession } from "@/lib/auth/session";
import { loadCareExpertWorkspace } from "@/lib/care/expert-workspace";
import { getCareListingSettings } from "@/app/dashboard/expert/space-actions";
import { missingRelation, resolveCareExpertId } from "@/lib/expert/care-auth";
import { loadExpertSpace } from "@/lib/expert/space-server";
import { getServiceRoleClient } from "@/lib/supabase/server";
import { isByoundCarePraticienEmail } from "@/lib/care/praticien-emails";
import { readPraticienPreviewContext } from "@/lib/control/praticien-preview";
import {
  isOccupiedSlot,
  mergeAppointments,
  parisYmd,
  sessionsOnParisDay,
  upcomingAppointmentsFromSlots,
  unbilledWork,
  weekCapacity,
  type DashboardAppointment,
  type DashboardInvoice,
} from "@/lib/praticien/dashboard-home";
import { loadJessicaDashboardInvoices } from "@/lib/praticien/jessica-cabinet-invoices";
import type { SlotFormat } from "@/lib/expert/space-model";

export type HomeClient = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  address_line?: string | null;
  postal_code?: string | null;
  city?: string | null;
};

export type PraticienHomeData = {
  firstName: string;
  nowIso: string;
  vatLiable: boolean;
  cabinetAddress: string | null;
  sessionDurationMin: number;
  bufferMin: number;
  format: SlotFormat;
  clients: HomeClient[];
  invoices: DashboardInvoice[];
  appointments: DashboardAppointment[];
  sessionsToday: number;
  completedEnds: string[];
  week: { free: number; proposed: number };
  todos: { toInvoiceCount: number; toInvoiceCents: number; testsCount: number; adminDocsCount: number };
};

export async function loadPraticienHome(): Promise<PraticienHomeData> {
  const now = new Date();
  const session = await getSession();
  const space = await loadExpertSpace();
  const listing = await getCareListingSettings().catch(() => null);
  const cabinetAddress = [listing?.address, listing?.city].filter(Boolean).join(", ") || null;
  const expertId = session?.id
    ? ((await resolveCareExpertId(session.id, session.email)) ?? session.id)
    : space.profile.id;
  const ids = [...new Set([expertId, session?.id, space.profile.id].filter(Boolean) as string[])];
  const db = getServiceRoleClient();

  let invoices: DashboardInvoice[] = [];
  let clients: HomeClient[] = [];
  let testsCount = 0;
  let bookings: DashboardAppointment[] = [];

  if (db && ids.length) {
    const [invoiceRes, clientRes, responseRes] = await Promise.all([
      db
        .from("expert_care_invoices")
        .select("id,amount_cents,status,sent_at,created_at")
        .in("expert_id", ids)
        .order("created_at", { ascending: false }),
      db
        .from("expert_care_clients")
        .select("id,first_name,last_name,email,phone,address_line,postal_code,city")
        .in("expert_id", ids)
        .order("created_at", { ascending: false }),
      db.from("expert_care_responses").select("id").in("expert_id", ids),
    ]);
    if (!invoiceRes.error && !missingRelation(invoiceRes.error)) {
      invoices = (invoiceRes.data ?? []).map((row) => ({
        id: String(row.id),
        amountCents: Number(row.amount_cents) || 0,
        status: String(row.status ?? "draft"),
        sentAt: row.sent_at ? String(row.sent_at) : null,
        createdAt: String(row.created_at ?? now.toISOString()),
      }));
    }
    const preview = await readPraticienPreviewContext();
    const actingEmail = preview && !preview.expired ? preview.expertEmail : session?.email;
    if (isByoundCarePraticienEmail(actingEmail)) {
      invoices = [...(await loadJessicaDashboardInvoices(db, actingEmail)), ...invoices];
    }
    if (!clientRes.error) {
      clients = (clientRes.data ?? []).map((row) => ({
        id: String(row.id),
        first_name: String(row.first_name ?? ""),
        last_name: String(row.last_name ?? ""),
        email: String(row.email ?? ""),
        phone: row.phone ? String(row.phone) : null,
        address_line: row.address_line ? String(row.address_line) : null,
        postal_code: row.postal_code ? String(row.postal_code) : null,
        city: row.city ? String(row.city) : null,
      }));
    } else {
      const basic = await db
        .from("expert_care_clients")
        .select("id,first_name,last_name,email,phone")
        .in("expert_id", ids)
        .order("created_at", { ascending: false });
      if (!basic.error) {
        clients = (basic.data ?? []).map((row) => ({
          id: String(row.id),
          first_name: String(row.first_name ?? ""),
          last_name: String(row.last_name ?? ""),
          email: String(row.email ?? ""),
          phone: row.phone ? String(row.phone) : null,
        }));
      }
    }
    if (!responseRes.error) testsCount = (responseRes.data ?? []).length;
  }

  try {
    const workspace = await loadCareExpertWorkspace();
    bookings = workspace.bookings
      .filter((item) => item.status === "confirmed")
      .map((item) => ({
        id: item.id,
        startsAt: item.starts_at,
        endsAt: item.ends_at,
        clientName: [item.client_first_name, item.client_last_name].filter(Boolean).join(" ").trim() || "Client",
        clientId: null,
        format: item.format === "cabinet" ? "cabinet" : "visio",
        serviceName: item.service_name,
        visioUrl: null,
        address: item.format === "cabinet" ? cabinetAddress : null,
      }));
  } catch {
    bookings = [];
  }

  const fromSlots = upcomingAppointmentsFromSlots(space.slots, cabinetAddress, now, 12);
  const appointments = mergeAppointments(fromSlots, bookings, now, 5);
  const todayYmd = parisYmd(now);
  const sessionsToday = sessionsOnParisDay(
    [...fromSlots, ...bookings, ...space.slots.filter(isOccupiedSlot).map((slot) => ({
      id: slot.id,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      clientName: slot.client ?? "",
      clientId: slot.clientId ?? null,
      format: (slot.format === "presentiel" ? "cabinet" : "visio") as "visio" | "cabinet",
      serviceName: "",
      visioUrl: null,
      address: null,
    }))],
    todayYmd,
  );
  const completedEnds = [
    ...new Set(
      [
        ...space.slots.filter(isOccupiedSlot).map((slot) => slot.endsAt),
        ...bookings.map((item) => item.endsAt),
      ].filter((iso) => new Date(iso).getTime() <= now.getTime()),
    ),
  ];
  const vatLiable = space.profile.vatLiable === true;
  const adminDocsCount = space.documents.filter((document) => document.status === "to_sign").length;
  const todo = unbilledWork(space.slots, invoices, vatLiable, now);
  const week = weekCapacity(space.slots, now);

  return {
    firstName: space.profile.firstName || space.profile.name.split(" ")[0] || "vous",
    nowIso: now.toISOString(),
    vatLiable,
    cabinetAddress,
    sessionDurationMin: space.sessionDurationMin,
    bufferMin: space.bufferMin,
    format: space.format,
    clients,
    invoices,
    appointments,
    sessionsToday,
    completedEnds,
    week,
    todos: {
      toInvoiceCount: todo.count,
      toInvoiceCents: todo.cents,
      testsCount,
      adminDocsCount,
    },
  };
}
