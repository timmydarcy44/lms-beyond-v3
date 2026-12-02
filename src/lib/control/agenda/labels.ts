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
