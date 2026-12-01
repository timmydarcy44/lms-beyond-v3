const MIGRATION_HINT =
  "Migration propositions Sur-mesure non appliquée (proposed_at). Appliquez supabase/migrations/20261201120000_surmesure_client_proposal.sql";

export function proposalMigrationHint(): string {
  return MIGRATION_HINT;
}

export function isProposalMigrationError(message: string | null | undefined): boolean {
  return /proposed_at|proposal_status|proposal_change_request|training_course_proposal_notes/i.test(
    message ?? "",
  );
}

export function proposalStatusLabel(status: string | null | undefined): string {
  if (status === "change_requested") return "Modification demandée";
  if (status === "proposed") return "Proposée";
  if (status === "draft") return "Brouillon";
  return "Non proposée";
}

export function formatProposalDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}
