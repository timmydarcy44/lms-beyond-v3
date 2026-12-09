export const PUBLIC_EXPERT_REQUIRED_FIELDS = [
  "photo",
  "nom",
  "titre",
  "accroche",
  "presentation",
  "specialite",
  "formats",
  "zone",
] as const;

export type PublicExpertRequiredField = (typeof PUBLIC_EXPERT_REQUIRED_FIELDS)[number];

export type PublicExpertGateInput = {
  firstName?: string | null;
  lastName?: string | null;
  headline?: string | null;
  tagline?: string | null;
  bio?: string | null;
  photoUrl?: string | null;
  specialties?: string[] | null;
  formats?: string[] | null;
  regions?: string[] | null;
  verifiedAt?: string | null;
  reviewStatus?: string | null;
  requireTagline?: boolean;
};

const LABELS: Record<PublicExpertRequiredField, string> = {
  photo: "une photo professionnelle",
  nom: "votre nom",
  titre: "votre titre",
  accroche: "une phrase d’accroche",
  presentation: "votre présentation",
  specialite: "au moins une spécialité",
  formats: "vos formats d’intervention",
  zone: "votre zone d’intervention",
};

function filled(value: unknown) {
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.some((item) => String(item ?? "").trim().length > 0);
  return false;
}

export function missingPublicExpertFields(input: PublicExpertGateInput): PublicExpertRequiredField[] {
  const missing: PublicExpertRequiredField[] = [];
  if (!filled(input.photoUrl)) missing.push("photo");
  if (!filled(input.firstName) || !filled(input.lastName)) missing.push("nom");
  if (!filled(input.headline)) missing.push("titre");
  if (input.requireTagline !== false && !filled(input.tagline)) missing.push("accroche");
  if (!filled(input.bio)) missing.push("presentation");
  if (!filled(input.specialties)) missing.push("specialite");
  if (!filled(input.formats)) missing.push("formats");
  if (!filled(input.regions)) missing.push("zone");
  return missing;
}

export function publicExpertFieldLabel(field: PublicExpertRequiredField) {
  return LABELS[field];
}

export function isPubliclyVerified(input: Pick<PublicExpertGateInput, "verifiedAt" | "reviewStatus">) {
  return Boolean(input.verifiedAt) || input.reviewStatus === "approved";
}

export function isPublicExpertPublishable(input: PublicExpertGateInput) {
  return isPubliclyVerified(input);
}

export function looksLikeEmail(value: string) {
  return value.includes("@");
}

export function looksLikeUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim());
}
