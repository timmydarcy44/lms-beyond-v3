import type { QuoteToInvoice } from "@/lib/billing/quotes-to-invoice";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";

export const PIPELINE_STEPS = [
  { id: "draft", label: "Brouillon" },
  { id: "sent", label: "Envoyée" },
  { id: "accepted", label: "Acceptée" },
  { id: "quote", label: "Devis" },
  { id: "convention", label: "Convention" },
  { id: "done", label: "Réalisée" },
] as const;

export type PipelineStepId = (typeof PIPELINE_STEPS)[number]["id"];

export function resolvePipelineStep(
  course: SurMesureCourse,
  quotes: QuoteToInvoice[] = [],
): PipelineStepId {
  const pool = quotes.filter(
    (q) => q.trainingCourseId === course.id || !q.trainingCourseId,
  );
  const hasInvoice = pool.some((q) => Boolean(q.invoiceId));
  const conventionSent = pool.some((q) => Boolean(q.conventionSentAt));
  const hasQuote = pool.some((q) => Boolean(q.quoteNumber) || Boolean(q.devisSentAt) || q.amountHtCents > 0);

  if (hasInvoice) return "done";
  if (conventionSent) return "convention";
  if (hasQuote && (course.proposal_status === "accepted" || course.proposal_status === "proposed")) {
    return "quote";
  }
  if (course.proposal_status === "accepted") return "accepted";
  if (course.proposal_status === "proposed" || course.proposal_status === "change_requested") {
    return "sent";
  }
  return "draft";
}

export function pipelineTodo(step: PipelineStepId, changeRequested: boolean): string {
  if (changeRequested) return "Traiter la demande de modification.";
  if (step === "draft") return "Envoyer la proposition au client.";
  if (step === "sent") return "Attendre la réponse du client, ou relancer.";
  if (step === "accepted") return "Créer le devis. Le tarif dépend des formateurs retenus.";
  if (step === "quote") return "Envoyer la convention.";
  if (step === "convention") return "Suivre la session jusqu’à réalisation.";
  return "Dossier réalisé.";
}

export type PrimaryActionKind =
  | "send"
  | "nudge"
  | "view_request"
  | "create_quote"
  | "send_convention";

export function primaryActionForCourse(
  course: SurMesureCourse,
  step: PipelineStepId,
): { kind: PrimaryActionKind; label: string } {
  if (course.proposal_status === "change_requested") {
    return { kind: "view_request", label: "Voir la demande" };
  }
  if (step === "quote" || step === "convention" || step === "done") {
    return { kind: "send_convention", label: "Envoyer la convention" };
  }
  if (course.proposal_status === "accepted" || step === "accepted") {
    return { kind: "create_quote", label: "Créer le devis" };
  }
  if (course.proposal_status === "proposed" || course.proposed_at) {
    return { kind: "nudge", label: "Relancer" };
  }
  return { kind: "send", label: "Envoyer au client" };
}

export function statusChip(course: SurMesureCourse, orgName: string): {
  label: string;
  tone: "green" | "amber" | "muted";
} {
  if (course.proposal_status === "accepted") {
    const date = course.proposal_accepted_at
      ? new Date(course.proposal_accepted_at).toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "short",
        })
      : null;
    return {
      label: date
        ? `✓ Acceptée par ${orgName} · ${date}`
        : `✓ Acceptée par ${orgName}`,
      tone: "green",
    };
  }
  if (course.proposal_status === "change_requested") {
    return { label: "Modification demandée", tone: "amber" };
  }
  if (course.proposal_status === "proposed" || course.proposed_at) {
    return { label: "Envoyée", tone: "muted" };
  }
  if (course.proposal_status === "refused") return { label: "Refusée", tone: "amber" };
  if (course.proposal_status === "expired") return { label: "Expirée", tone: "amber" };
  return { label: "Brouillon", tone: "muted" };
}
