import type { AgendaEventType, AgendaLocationType } from "@/lib/control/agenda/types";

export const EVENT_TYPE_LABELS: Record<AgendaEventType, string> = {
  rdv_client: "Rendez-vous · Client",
  rdv_prospect: "Rendez-vous · Prospect",
  visio: "Visio",
  formation: "Formation",
  interne: "Interne",
  evenement: "Événement",
  care_prive: "Byound Care · créneau privé",
};

export const EVENT_TYPE_CHIP: Record<AgendaEventType, string> = {
  rdv_client: "Rendez-vous · Client",
  rdv_prospect: "Rendez-vous · Prospect",
  visio: "Visio",
  formation: "Formation",
  interne: "Interne",
  evenement: "Événement",
  care_prive: "Byound Care",
};

export const LOCATION_LABELS: Record<AgendaLocationType, string> = {
  sur_place: "Sur place",
  visio: "Visio",
  telephone: "Téléphone",
};

export function formatAgendaLocation(input: {
  locationType?: string | null;
  locationLabel?: string | null;
  visioUrl?: string | null;
}) {
  const type = String(input.locationType ?? "").trim() as AgendaLocationType | "";
  const typeLabel = type && type in LOCATION_LABELS ? LOCATION_LABELS[type] : "";
  const detail = String(input.locationLabel ?? "").trim();
  const visio = String(input.visioUrl ?? "").trim();
  return [typeLabel, detail, visio && visio !== detail ? visio : ""].filter(Boolean).join(" · ") || "À préciser";
}
