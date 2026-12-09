import { missingPublicExpertFields, type PublicExpertRequiredField } from "@/lib/expert/public-expert-gate";

export type PublicPageStatus = "incomplete" | "pending_review" | "live";

export type PublicPageCompletion = {
  percent: number;
  status: PublicPageStatus;
  statusLabel: string;
  missing: Array<{ id: string; label: string; href: string }>;
  recommended: Array<{ id: string; label: string; href: string }>;
  publicHref: string;
};

const REQUIRED_LINKS: Record<PublicExpertRequiredField, { label: string; href: string }> = {
  photo: { label: "Photo professionnelle", href: "/dashboard/expert/profile?edit=1#identite" },
  nom: { label: "Nom", href: "/dashboard/expert/profile?edit=1#identite" },
  titre: { label: "Titre", href: "/dashboard/expert/profile?edit=1#identite" },
  accroche: { label: "Phrase d’accroche", href: "/dashboard/expert/profile?edit=1#accroche" },
  presentation: { label: "Présentation", href: "/dashboard/expert/profile?edit=1#presentation" },
  specialite: { label: "Au moins une spécialité", href: "/dashboard/expert/profile?edit=1#specialites" },
  formats: { label: "Formats d’intervention", href: "/dashboard/expert/profile?edit=1#specialites" },
  zone: { label: "Zone d’intervention", href: "/dashboard/expert/profile?edit=1#zone" },
};

export function buildPublicPageCompletion(input: {
  firstName?: string | null;
  lastName?: string | null;
  headline?: string | null;
  tagline?: string | null;
  bio?: string | null;
  photoUrl?: string | null;
  specialties?: string[] | null;
  formats?: string[] | null;
  regions?: string[] | null;
  languages?: string[] | null;
  approachPoints?: unknown;
  hasApprovedFormation?: boolean;
  verifiedAt?: string | null;
  reviewStatus?: string | null;
  publicSlug?: string | null;
  expertId: string;
}): PublicPageCompletion {
  const missingFields = missingPublicExpertFields({
    ...input,
    requireTagline: true,
  });
  const requiredTotal = 8;
  const filledRequired = requiredTotal - missingFields.length;
  const recommended: Array<{ id: string; label: string; href: string }> = [];
  if (!(input.languages ?? []).some((item) => String(item).trim())) {
    recommended.push({ id: "langues", label: "Langues", href: "/dashboard/expert/profile?edit=1#zone" });
  }
  const points = Array.isArray(input.approachPoints) ? input.approachPoints : [];
  if (points.length < 3) {
    recommended.push({ id: "points", label: "3 points forts de votre approche", href: "/dashboard/expert/profile?edit=1#approche" });
  }
  if (!input.hasApprovedFormation) {
    recommended.push({
      id: "formation",
      label: "Au moins une formation proposée",
      href: "/dashboard/expert/formations/proposer",
    });
  }
  const extraFilled = [recommended.length < 3, points.length >= 3, Boolean(input.hasApprovedFormation)].filter(Boolean).length;
  const percent = Math.round(((filledRequired + extraFilled * 0.2) / (requiredTotal + 0.6)) * 100);
  const publishable = Boolean(input.verifiedAt) || input.reviewStatus === "approved";
  const status: PublicPageStatus = publishable ? "live" : missingFields.length ? "incomplete" : "pending_review";
  const statusLabel =
    status === "live" ? "En ligne" : status === "pending_review" ? "En attente de validation Byound" : "Incomplète";
  const slug = input.publicSlug || input.expertId;
  return {
    percent: Math.max(0, Math.min(100, percent)),
    status,
    statusLabel,
    missing: missingFields.map((id) => ({ id, ...REQUIRED_LINKS[id] })),
    recommended,
    publicHref: `/experts/${slug}${status === "live" ? "" : "?apercu=1"}`,
  };
}
