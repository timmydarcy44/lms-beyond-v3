import type { ExpertSlot } from "@/lib/expert/space-model";

const GENERIC_REASON = /^(rendez-vous|séance|seance)$/i;

export function splitClientName(full: string | null | undefined) {
  const parts = String(full ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return { firstName: "", lastName: "" };
  if (parts.length === 1) return { firstName: parts[0], lastName: "" };
  return { firstName: parts.slice(0, -1).join(" "), lastName: parts[parts.length - 1] ?? "" };
}

export function appointmentSourceId(slot: Pick<ExpertSlot, "id" | "bookingId">) {
  if (slot.bookingId) return slot.bookingId;
  if (slot.id.startsWith("care-book:")) return slot.id.slice("care-book:".length);
  return slot.id;
}

export function sessionMatchesRdv(sessionId: string, rdv: string) {
  const a = sessionId.replace(/^book:/, "").replace(/^care-book:/, "");
  const b = rdv.replace(/^book:/, "").replace(/^care-book:/, "");
  return sessionId === rdv || a === b;
}

export function appointmentReason(input: { serviceName?: string | null; priorCount: number }) {
  const service = String(input.serviceName ?? "").trim();
  const generic = !service || GENERIC_REASON.test(service);
  if (input.priorCount <= 0) return generic ? "Premier rendez-vous" : service;
  return generic ? "Consultation de suivi" : service;
}

export function clientKeyForSlot(slot: Pick<ExpertSlot, "clientId" | "clientEmail" | "client">) {
  return slot.clientId || String(slot.clientEmail ?? "").trim().toLowerCase() || String(slot.client ?? "").trim().toLowerCase();
}

export function enrichAppointmentLabels(slots: ExpertSlot[]): ExpertSlot[] {
  const rdvIndexes = new Map<string, number>();
  const ordered = slots
    .map((slot, index) => ({ slot, index }))
    .filter((item) => item.slot.kind === "rendez_vous" && !String(item.slot.importStatus ?? "").startsWith("annule"))
    .sort((a, b) => new Date(a.slot.startsAt).getTime() - new Date(b.slot.startsAt).getTime());

  const reasons = new Map<string, string>();
  for (const item of ordered) {
    const key = clientKeyForSlot(item.slot) || item.slot.id;
    const prior = rdvIndexes.get(key) ?? 0;
    rdvIndexes.set(key, prior + 1);
    reasons.set(item.slot.id, appointmentReason({ serviceName: item.slot.serviceName ?? item.slot.title, priorCount: prior }));
  }

  return slots.map((slot) => {
    const parsed = splitClientName(slot.client);
    const firstName = slot.clientFirstName?.trim() || parsed.firstName;
    const lastName = slot.clientLastName?.trim() || parsed.lastName;
    return {
      ...slot,
      clientFirstName: firstName || null,
      clientLastName: lastName || null,
      reason: slot.kind === "rendez_vous" ? reasons.get(slot.id) ?? appointmentReason({ serviceName: slot.serviceName ?? slot.title, priorCount: 0 }) : slot.reason ?? null,
    };
  });
}

export function formatAgendaClientName(slot: Pick<ExpertSlot, "clientFirstName" | "clientLastName" | "client">) {
  const last = String(slot.clientLastName ?? "").trim();
  const first = String(slot.clientFirstName ?? "").trim();
  const labeled = [last ? last.toLocaleUpperCase("fr-FR") : "", first].filter(Boolean).join(" ");
  return labeled || slot.client || "Client";
}
