export type ClientKind = "parent" | "adulte" | "entreprise";

export const CLIENT_KIND_LABEL: Record<ClientKind, string> = {
  parent: "Parent",
  adulte: "Adulte",
  entreprise: "Entreprise",
};

export function parseClientKind(value: unknown, followUp?: string | null): ClientKind {
  if (value === "parent" || value === "adulte" || value === "entreprise") return value;
  if (followUp === "one_child" || followUp === "two_children") return "parent";
  return "adulte";
}

export type ClientFicheTab = "apercu" | "seances" | "tests" | "documents";

export function parseClientFicheTab(value: unknown): ClientFicheTab {
  if (value === "seances" || value === "tests" || value === "documents") return value;
  return "apercu";
}

export type ClientFicheSession = {
  id: string;
  startsAt: string;
  endsAt: string;
  durationMin: number;
  format: "visio" | "cabinet";
  location: string;
  prestation: string | null;
  visioUrl: string | null;
  status: "planifiee" | "realisee";
};

export type ClientFicheHistory = {
  id: string;
  at: string;
  title: string;
  detail: string;
  tone: "pink" | "green" | "muted";
};
