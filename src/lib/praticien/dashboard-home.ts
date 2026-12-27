import { parisWallToUtc } from "@/lib/care/available-slots";
import { careInvoiceVatBreakdown } from "@/lib/expert/care-invoice";
import { slotsOverlap, type ExpertSlot } from "@/lib/expert/space-model";

export const PARIS_TZ = "Europe/Paris";
export type CaPeriod = "month" | "quarter" | "year";

export type DashboardInvoice = {
  id: string;
  amountCents: number;
  status: string;
  sentAt: string | null;
  createdAt: string;
};

export type DashboardAppointment = {
  id: string;
  startsAt: string;
  endsAt: string;
  clientName: string;
  clientId: string | null;
  format: "visio" | "cabinet";
  serviceName: string;
  visioUrl: string | null;
  address: string | null;
};

function parisParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: PARIS_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "long",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return {
    ymd: `${get("year")}-${get("month")}-${get("day")}`,
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")),
    weekday: get("weekday"),
  };
}

export function parisYmd(date: Date) {
  return parisParts(date).ymd;
}

export function greetingWord(now: Date) {
  return parisParts(now).hour >= 18 ? "Bonsoir" : "Bonjour";
}

export function headerDateLabel(now: Date) {
  const raw = now.toLocaleDateString("fr-FR", {
    timeZone: PARIS_TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function invoiceHtCents(amountCents: number, vatLiable: boolean) {
  if (!vatLiable) return Math.max(0, amountCents);
  return careInvoiceVatBreakdown(amountCents, true).htCents;
}

export function invoiceIssuedAt(invoice: DashboardInvoice) {
  return invoice.sentAt || invoice.createdAt;
}

export function isInvoiceSent(invoice: DashboardInvoice) {
  return Boolean(invoice.sentAt) || invoice.status === "sent" || invoice.status === "paid";
}

function startOfParisMonth(year: number, month: number) {
  return parisWallToUtc(`${year}-${String(month).padStart(2, "0")}-01`, "00:00");
}

function addParisMonths(year: number, month: number, delta: number) {
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

export function periodRange(period: CaPeriod, now: Date, offset = 0): { start: Date; end: Date; label: string } {
  const p = parisParts(now);
  if (period === "month") {
    const { year, month } = addParisMonths(p.year, p.month, offset);
    const start = startOfParisMonth(year, month);
    const next = addParisMonths(year, month, 1);
    const end = startOfParisMonth(next.year, next.month);
    const label = start.toLocaleDateString("fr-FR", { timeZone: PARIS_TZ, month: "long", year: "numeric" });
    return { start, end, label: label.charAt(0).toUpperCase() + label.slice(1) };
  }
  if (period === "quarter") {
    const baseQ = Math.floor((p.month - 1) / 3);
    const shifted = baseQ + offset;
    const year = p.year + Math.floor(shifted / 4);
    const q = ((shifted % 4) + 4) % 4;
    const month = q * 3 + 1;
    const start = startOfParisMonth(year, month);
    const next = addParisMonths(year, month, 3);
    const end = startOfParisMonth(next.year, next.month);
    return { start, end, label: `T${q + 1} ${year}` };
  }
  const year = p.year + offset;
  const start = startOfParisMonth(year, 1);
  const end = startOfParisMonth(year + 1, 1);
  return { start, end, label: String(year) };
}

export function previousPeriodName(period: CaPeriod) {
  if (period === "month") return "mois précédent";
  if (period === "quarter") return "trimestre précédent";
  return "année précédente";
}

export function invoicesInRange(invoices: DashboardInvoice[], start: Date, end: Date) {
  const a = start.getTime();
  const b = end.getTime();
  return invoices.filter((invoice) => {
    const t = new Date(invoiceIssuedAt(invoice)).getTime();
    return t >= a && t < b;
  });
}

export function caTotals(invoices: DashboardInvoice[], vatLiable: boolean, start: Date, end: Date) {
  const rows = invoicesInRange(invoices, start, end);
  let billedHt = 0;
  let collectedHt = 0;
  let pendingHt = 0;
  for (const invoice of rows) {
    const ht = invoiceHtCents(invoice.amountCents, vatLiable);
    billedHt += ht;
    if (isInvoiceSent(invoice)) collectedHt += ht;
    else pendingHt += ht;
  }
  return { billedHt, collectedHt, pendingHt, count: rows.length };
}

export function caDeltaPercent(current: number, previous: number) {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export function rollingMonthBars(invoices: DashboardInvoice[], vatLiable: boolean, now: Date, count = 7) {
  const p = parisParts(now);
  const bars: Array<{ key: string; label: string; cents: number; current: boolean }> = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const { year, month } = addParisMonths(p.year, p.month, -i);
    const start = startOfParisMonth(year, month);
    const next = addParisMonths(year, month, 1);
    const end = startOfParisMonth(next.year, next.month);
    const { billedHt } = caTotals(invoices, vatLiable, start, end);
    const short = start.toLocaleDateString("fr-FR", { timeZone: PARIS_TZ, month: "short" }).replace(".", "");
    bars.push({
      key: `${year}-${String(month).padStart(2, "0")}`,
      label: short.charAt(0).toUpperCase() + short.slice(1),
      cents: billedHt,
      current: i === 0,
    });
  }
  return bars;
}

export function eurosLabel(cents: number) {
  return (cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

export function eurosExact(cents: number) {
  return (cents / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function isOccupiedSlot(slot: ExpertSlot) {
  if (slot.kind === "indisponible" || slot.kind === "disponible" || slot.kind === "formation") return false;
  return Boolean(slot.client || slot.kind === "rendez_vous" || slot.bookingId);
}

export function upcomingAppointmentsFromSlots(
  slots: ExpertSlot[],
  cabinetAddress: string | null,
  now: Date,
  limit = 5,
): DashboardAppointment[] {
  return slots
    .filter(isOccupiedSlot)
    .filter((slot) => new Date(slot.endsAt).getTime() >= now.getTime())
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
    .slice(0, limit)
    .map((slot) => {
      const visio = slot.format === "visio" || slot.format === "both";
      const location = slot.location?.trim() || "";
      return {
        id: slot.id,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
        clientName: slot.client?.trim() || "Client",
        clientId: slot.clientId ?? null,
        format: visio ? "visio" : "cabinet",
        serviceName: slot.serviceName?.trim() || slot.title?.trim() || "Séance",
        visioUrl: visio && /^https?:\/\//i.test(location) ? location : null,
        address: visio ? null : location || cabinetAddress,
      };
    });
}

export function mergeAppointments(primary: DashboardAppointment[], extra: DashboardAppointment[], now: Date, limit = 5) {
  const seen = new Set<string>();
  const all = [...primary, ...extra]
    .filter((item) => new Date(item.endsAt).getTime() >= now.getTime())
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  const out: DashboardAppointment[] = [];
  for (const item of all) {
    const key = `${item.startsAt}|${item.clientName.toLowerCase()}`;
    if (seen.has(key) || seen.has(item.id)) continue;
    seen.add(key);
    seen.add(item.id);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

export function sessionsOnParisDay(appointments: DashboardAppointment[], ymd: string) {
  return appointments.filter((item) => parisYmd(new Date(item.startsAt)) === ymd).length;
}

export function completedSessionsInRange(slots: ExpertSlot[], bookings: DashboardAppointment[], start: Date, end: Date) {
  const a = start.getTime();
  const b = end.getTime();
  const fromSlots = slots.filter(isOccupiedSlot).filter((slot) => {
    const t = new Date(slot.endsAt).getTime();
    return t >= a && t < b && t <= Date.now();
  });
  const fromBookings = bookings.filter((item) => {
    const t = new Date(item.endsAt).getTime();
    return t >= a && t < b && t <= Date.now();
  });
  return new Set([...fromSlots.map((item) => item.id), ...fromBookings.map((item) => item.id)]).size;
}

export function weekCapacity(slots: ExpertSlot[], now: Date) {
  const start = parisWallToUtc(parisYmd(now), "00:00").getTime();
  const end = start + 7 * 24 * 60 * 60 * 1000;
  const inWindow = (iso: string) => {
    const t = new Date(iso).getTime();
    return t >= start && t < end;
  };
  const proposed = slots.filter((slot) => {
    if (slot.kind === "indisponible" || slot.kind === "formation") return false;
    if (String(slot.importStatus ?? "").startsWith("annule")) return false;
    if (!inWindow(slot.startsAt)) return false;
    if (slot.kind !== "disponible") return true;
    return !slots.some(
      (other) =>
        other.id !== slot.id &&
        (other.kind === "rendez_vous" || other.kind === "formation" || other.kind === "indisponible" || Boolean(other.bookingId)) &&
        !String(other.importStatus ?? "").startsWith("annule") &&
        slotsOverlap(slot.startsAt, slot.endsAt, other.startsAt, other.endsAt),
    );
  });
  const free = proposed.filter((slot) => slot.kind === "disponible" && !slot.client && !slot.bookingId);
  return { free: free.length, proposed: proposed.length };
}

export function groupAppointmentLabel(startsAt: string, now: Date) {
  const ymd = parisYmd(new Date(startsAt));
  const today = parisYmd(now);
  const next = parisYmd(new Date(parisWallToUtc(today, "12:00").getTime() + 24 * 60 * 60 * 1000));
  if (ymd === today) return "Aujourd’hui";
  if (ymd === next) return "Demain";
  const raw = new Date(startsAt).toLocaleDateString("fr-FR", {
    timeZone: PARIS_TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function agendaDayChip(iso: string) {
  const date = new Date(iso);
  const dow = date
    .toLocaleDateString("fr-FR", { timeZone: PARIS_TZ, weekday: "short" })
    .replace(".", "")
    .toLocaleUpperCase("fr-FR");
  const month = date
    .toLocaleDateString("fr-FR", { timeZone: PARIS_TZ, month: "short" })
    .replace(".", "")
    .toLocaleUpperCase("fr-FR");
  return { dow, day: parisParts(date).day, month };
}

export function appointmentTime(startsAt: string) {
  return new Date(startsAt).toLocaleTimeString("fr-FR", {
    timeZone: PARIS_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

export function appointmentDurationMin(startsAt: string, endsAt: string) {
  return Math.max(1, Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60000));
}

export function isLiveOrSoon(startsAt: string, endsAt: string, now: Date) {
  const start = new Date(startsAt).getTime();
  const end = new Date(endsAt).getTime();
  const t = now.getTime();
  return (t >= start && t < end) || (start > t && start - t <= 15 * 60 * 1000);
}

export function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function unbilledWork(slots: ExpertSlot[], invoices: DashboardInvoice[], vatLiable: boolean, now: Date) {
  const drafts = invoices.filter((invoice) => !isInvoiceSent(invoice));
  const sentCount = invoices.filter(isInvoiceSent).length;
  const past = slots.filter(isOccupiedSlot).filter((slot) => new Date(slot.endsAt).getTime() < now.getTime());
  const leftoverSessions = Math.max(0, past.length - sentCount);
  const count = drafts.length + leftoverSessions;
  const cents = drafts.reduce((sum, invoice) => sum + invoiceHtCents(invoice.amountCents, vatLiable), 0);
  return { count, cents };
}
