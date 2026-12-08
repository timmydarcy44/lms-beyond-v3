export const AGENDA_EVENT_TYPES = [
  "rdv_client",
  "rdv_prospect",
  "visio",
  "formation",
  "interne",
  "evenement",
  "care_prive",
] as const;

export type AgendaEventType = (typeof AGENDA_EVENT_TYPES)[number];

export const AGENDA_LOCATION_TYPES = ["sur_place", "visio", "telephone"] as const;
export type AgendaLocationType = (typeof AGENDA_LOCATION_TYPES)[number];

export type AgendaActionStatus = "a_faire" | "fait";

export const AGENDA_TEAM_COLOR = "#5EA2FF";
export const AGENDA_COLORS = {
  jerome: "#FF9B54",
  jessica: "#3FD0B8",
  timmy: "#8B7BFF",
  team: AGENDA_TEAM_COLOR,
} as const;

export type AgendaMember = {
  id: string;
  firstName: string;
  fullName: string;
  email: string;
  initials: string;
  color: string;
};

export type AgendaEvent = {
  id: string;
  title: string;
  type: AgendaEventType;
  startsAt: string;
  endsAt: string;
  allDay: boolean;
  locationType: AgendaLocationType | null;
  locationLabel: string;
  visioUrl: string;
  organizationId: string | null;
  organizationName: string;
  pipelineDealId: string | null;
  contactName: string;
  contactEmail: string;
  contactRole: string;
  objective: string;
  needs: string;
  nextStep: string;
  presentIds: string[];
  presentOther: string;
  notes: string;
  report: string;
  createdBy: string;
  participantIds: string[];
  alert: boolean;
  isPrivateMasked: boolean;
  isExternal?: boolean;
  externalFeedLabel?: string;
  readOnly?: boolean;
};

export type AgendaAction = {
  id: string;
  title: string;
  withLabel: string;
  organizationId: string | null;
  organizationName: string;
  channelLabel: string;
  dueDate: string | null;
  status: AgendaActionStatus;
  sourceEventId: string | null;
  sourceEventTitle: string;
  assigneeIds: string[];
  createdBy: string;
  doneAt: string | null;
  alert: boolean;
  href?: string;
  origin?: "agenda" | "tool";
};

export type AgendaBoard = {
  viewerId: string;
  members: AgendaMember[];
  events: AgendaEvent[];
  actions: AgendaAction[];
};
