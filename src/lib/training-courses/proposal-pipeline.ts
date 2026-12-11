import type { QuoteToInvoice } from "@/lib/billing/quotes-to-invoice";
import { isSurmesureClientRequest } from "@/lib/formation-dossier/constants";
import type { SurMesureCourse } from "@/lib/training-courses/surmesure-ui";

/** Co-création Super : proposition pédagogique, puis devis. */
export const PIPELINE_STEPS = [
  { id: "draft", label: "Brouillon" },
  { id: "sent", label: "Envoyée" },
  { id: "accepted", label: "Acceptée" },
  { id: "quote", label: "Devis" },
  { id: "convention", label: "Convention" },
  { id: "done", label: "Réalisée" },
] as const;

/** Demande « Créer et demander » : pas de proposition Super à envoyer. */
export const INCOMING_PIPELINE_STEPS = [
  { id: "draft", label: "Demande" },
  { id: "quote", label: "Devis" },
  { id: "convention", label: "Convention" },
  { id: "done", label: "Réalisée" },
] as const;

export type PipelineKind = "cocreate" | "incoming";
export type PipelineStepId = (typeof PIPELINE_STEPS)[number]["id"];

export function pipelineStepsFor(kind: PipelineKind) {
  return kind === "incoming" ? INCOMING_PIPELINE_STEPS : PIPELINE_STEPS;
}

function quotesForCourse(course: SurMesureCourse, quotes: QuoteToInvoice[]) {
  return quotes.filter((q) => q.trainingCourseId === course.id);
}

function hasUsableQuote(q: QuoteToInvoice) {
  return Boolean(q.quoteNumber) || Boolean(q.devisSentAt) || Boolean(q.hasDevis);
}

export function resolvePipelineStep(
  course: SurMesureCourse,
  quotes: QuoteToInvoice[] = [],
  kind: PipelineKind = "cocreate",
): PipelineStepId {
  const pool = quotesForCourse(course, quotes);
  const hasInvoice = pool.some((q) => Boolean(q.invoiceId));
  const conventionSent = pool.some((q) => Boolean(q.conventionSentAt));
  const hasQuote = pool.some(hasUsableQuote);

  if (kind === "incoming") {
    if (hasInvoice) return "done";
    if (conventionSent) return "convention";
    if (hasQuote) return "quote";
    return "draft";
  }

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

export function pipelineTodo(
  step: PipelineStepId,
  changeRequested: boolean,
  kind: PipelineKind = "cocreate",
  quotes: QuoteToInvoice[] = [],
  course?: SurMesureCourse,
): string {
  if (changeRequested && kind === "cocreate") return "Traiter la demande de modification.";
  if (kind === "incoming") {
    const pool = course ? quotesForCourse(course, quotes) : quotes;
    const signed = pool.some((q) => Boolean(q.devisSignedAt));
    if (step === "draft") return "Établir le devis pour cette demande.";
    if (step === "quote") {
      return signed
        ? "Le devis est signé : établir la convention."
        : "Le devis part. À la signature, établir la convention.";
    }
    if (step === "convention") return "Suivre la session jusqu’à réalisation.";
    return "Dossier réalisé.";
  }
  if (step === "draft") return "Qualifier la demande et préparer une proposition.";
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
  | "send_quote"
  | "send_convention"
  | "open_dossier";

export function primaryActionForCourse(
  course: SurMesureCourse,
  step: PipelineStepId,
  kind: PipelineKind = "cocreate",
  quotes: QuoteToInvoice[] = [],
): { kind: PrimaryActionKind; label: string } {
  if (kind === "incoming") {
    const pool = quotesForCourse(course, quotes);
    const hasQuote = pool.some(hasUsableQuote);
    const devisSent = pool.some((q) => Boolean(q.devisSentAt));
    const conventionSent = pool.some((q) => Boolean(q.conventionSentAt));
    if (!hasQuote) return { kind: "create_quote", label: "Faire le devis" };
    if (!devisSent) return { kind: "send_quote", label: "Envoyer le devis" };
    if (!conventionSent) return { kind: "send_convention", label: "Faire la convention" };
    return { kind: "open_dossier", label: "Voir le dossier" };
  }

  if (course.proposal_status === "change_requested") {
    return { kind: "view_request", label: "Voir la demande" };
  }
  if (step === "quote" || step === "convention") {
    return { kind: "send_convention", label: "Faire la convention" };
  }
  if (step === "done") {
    return { kind: "open_dossier", label: "Voir le dossier" };
  }
  if (course.proposal_status === "accepted" || step === "accepted") {
    return { kind: "create_quote", label: "Faire le devis" };
  }
  if (course.proposal_status === "proposed" || course.proposed_at) {
    return { kind: "nudge", label: "Relancer" };
  }
  return { kind: "send", label: "Envoyer au client" };
}

export function statusChip(
  course: SurMesureCourse,
  orgName: string,
  kind: PipelineKind = "cocreate",
  step?: PipelineStepId,
): {
  label: string;
  tone: "green" | "amber" | "muted";
} {
  if (kind === "incoming") {
    if (step === "done") return { label: "Réalisée", tone: "green" };
    if (step === "convention") return { label: "Convention", tone: "green" };
    if (step === "quote") return { label: "Devis", tone: "amber" };
    return { label: "Demande entrante", tone: "muted" };
  }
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

export function isIncomingCourseRequest(input: {
  dossierSource?: string | null;
  dossierNotes?: string | null;
  longDescription?: string | null;
}): boolean {
  if (isSurmesureClientRequest({ source: input.dossierSource, notes: input.dossierNotes })) return true;
  return /^Demande entreprise\s*:/m.test(String(input.longDescription ?? ""));
}
