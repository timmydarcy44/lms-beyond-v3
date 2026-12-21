import { isSurmesureClientRequest } from "@/lib/formation-dossier/constants";

export const CLIENT_SUIVI_STEPS = [
  { id: "demande", label: "Demande" },
  { id: "devis", label: "Devis" },
  { id: "convention", label: "Convention" },
  { id: "realisee", label: "Réalisée" },
] as const;

export type ClientSuiviStepId = (typeof CLIENT_SUIVI_STEPS)[number]["id"];

export type OrgFormationSuiviItem = {
  id: string;
  title: string;
  kind: "catalogue" | "surmesure";
  kindLabel: string;
  createdAt: string | null;
  step: ClientSuiviStepId;
  note: string;
  trainingCourseId: string | null;
  href: string;
};

export function clientSuiviStepFromDossierStatus(status: string | null | undefined): ClientSuiviStepId {
  const value = String(status ?? "").trim().toLowerCase();
  if (value === "devis") return "devis";
  if (value === "convention" || value === "mise_en_place" || value === "session") return "convention";
  if (value === "fin" || value === "cloture") return "realisee";
  return "demande";
}

export function clientSuiviNote(step: ClientSuiviStepId): string {
  if (step === "devis") return "Byound prépare le devis. Il apparaîtra dans Devis et factures.";
  if (step === "convention") return "Devis reçu : la convention et la session se préparent.";
  if (step === "realisee") return "Cette formation est réalisée.";
  return "Byound a bien reçu votre demande.";
}

export function clientSuiviKind(row: { source?: string | null; notes?: string | null }): {
  kind: "catalogue" | "surmesure";
  kindLabel: string;
} {
  if (isSurmesureClientRequest(row)) {
    return { kind: "surmesure", kindLabel: "Créer et demander" };
  }
  return { kind: "catalogue", kindLabel: "Catalogue Byound" };
}
