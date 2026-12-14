import { z } from "zod";
import { CFA_APPLICATION_STATUSES, CFA_SPECIALIZATIONS } from "@/lib/cfa-applications";
import { CFA_EDUCATION_LEVELS, CFA_LEAD_SOURCES } from "@/lib/cfa/lead-sources";

const dossierId = z.string().trim().min(1, "Dossier requis.").max(80, "Dossier invalide.");

const feeMethods = ["cheque", "transfer", "card", "cash", "covered"] as const;

export function zodMessage(error: z.ZodError, fallback = "Requête invalide."): string {
  const issue = error.issues[0];
  if (!issue?.message) return fallback;
  if (/^invalid\b/i.test(issue.message) || issue.message === "Required") return fallback;
  return issue.message;
}

export function parseInput<T>(schema: z.ZodType<T>, value: unknown, fallback = "Requête invalide.") {
  const parsed = schema.safeParse(value);
  if (!parsed.success) return { ok: false as const, error: zodMessage(parsed.error, fallback) };
  return { ok: true as const, data: parsed.data };
}

export const saveCerfaSchema = z.object({
  action: z.literal("save_cerfa"),
  id: dossierId,
  cerfa: z.record(z.string(), z.string(), { error: "Les informations d'inscription sont incomplètes." }),
});

export const markFeeSchema = z.object({
  action: z.literal("mark_fee"),
  id: dossierId,
  method: z.enum(feeMethods, { error: "Choisissez un moyen de paiement." }),
});

export const revealFieldSchema = z.object({
  action: z.literal("audit_reveal"),
  id: dossierId,
  field: z.enum(["socialSecurityNumber", "rqth"], { error: "Champ sensible inconnu." }),
});

export const reviewDocumentSchema = z.object({
  action: z.literal("review_document"),
  id: dossierId,
  kind: z.string().trim().min(1, "Pièce requise.").max(80, "Pièce inconnue."),
  review: z.enum(["received", "validated", "refused"], { error: "Revue invalide." }),
  note: z.string().max(400, "Le motif est trop long.").optional(),
});

export const statusSchema = z.object({
  id: dossierId,
  status: z.enum(CFA_APPLICATION_STATUSES, { error: "Statut invalide." }),
  interviewAt: z
    .union([
      z.string().refine((value) => !Number.isNaN(new Date(value).getTime()), "Date d'entretien invalide."),
      z.null(),
    ])
    .optional(),
  interviewNotes: z.string().max(8000, "Le message est trop long.").optional(),
  decisionNotes: z.string().max(4000, "Le motif est trop long.").optional(),
  /** Super-admin : admettre même si le dossier administratif n’est pas complet. */
  forceAdmit: z.boolean().optional(),
});

const leadSourceValues = CFA_LEAD_SOURCES.map((item) => item.value) as [
  (typeof CFA_LEAD_SOURCES)[number]["value"],
  ...(typeof CFA_LEAD_SOURCES)[number]["value"][],
];
const specializationValues = CFA_SPECIALIZATIONS.map((item) => item.value) as [
  (typeof CFA_SPECIALIZATIONS)[number]["value"],
  ...(typeof CFA_SPECIALIZATIONS)[number]["value"][],
];
const educationValues = CFA_EDUCATION_LEVELS as unknown as [
  (typeof CFA_EDUCATION_LEVELS)[number],
  ...(typeof CFA_EDUCATION_LEVELS)[number][],
];

export const saveLeadSourceSchema = z.object({
  action: z.literal("save_lead_source"),
  id: dossierId,
  leadSource: z.enum(leadSourceValues, { error: "Provenance invalide." }),
});

const humanChannels = ["phone", "jpo", "direct_meeting", "prescriber"] as const;
const prescriberTypes = ["mission_locale", "france_travail", "cio", "autre"] as const;

export const createManualApplicationSchema = z.object({
  action: z.literal("create_manual"),
  firstName: z.string().trim().min(1, "Le prénom est requis.").max(100),
  lastName: z.string().trim().min(1, "Le nom est requis.").max(100),
  email: z.string().trim().toLowerCase().email("L'e-mail n'est pas valide.").max(240),
  phone: z.string().trim().max(40).optional(),
  specialization: z.enum(specializationValues, { error: "Spécialisation invalide." }),
  placement: z.enum(["prospect", "candidate"]).default("candidate"),
  sourceChannel: z.enum(humanChannels, { error: "Indiquez comment vous l'avez rencontré." }),
  sourceDetail: z.string().trim().max(240).optional(),
  prescriberType: z.enum(prescriberTypes).optional(),
  prescriberOrg: z.string().trim().max(160).optional(),
  prescriberContact: z.string().trim().max(160).optional(),
  contactConsent: z
    .boolean()
    .refine((value) => value === true, { error: "Le consentement de recontact est obligatoire." }),
  notifyCandidate: z.boolean().optional(),
  birthDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "La date de naissance est invalide.")
    .optional(),
  educationLevel: z.enum(educationValues, { error: "Niveau scolaire invalide." }).optional(),
  leadSource: z.enum(leadSourceValues, { error: "Provenance invalide." }).optional(),
});

export const fichePatchSchema = z.union([
  saveCerfaSchema,
  markFeeSchema,
  revealFieldSchema,
  reviewDocumentSchema,
  saveLeadSourceSchema,
  statusSchema,
]);

const optionalText = (max: number) => z.string().trim().max(max).optional();

export const placementSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_company"),
    applicationId: dossierId,
    companyName: z.string().trim().min(1, "Le nom de l'entreprise est requis.").max(160, "Le nom de l'entreprise est trop long."),
    siret: z
      .string()
      .trim()
      .max(20)
      .refine((value) => !value || /^\d{14}$/.test(value.replace(/\s/g, "")), "Le SIRET doit contenir 14 chiffres.")
      .optional(),
    city: optionalText(120),
  }),
  z.object({
    action: z.literal("set_company"),
    applicationId: dossierId,
    companyId: z.string().trim().min(1, "Entreprise requise.").max(80, "Entreprise invalide."),
  }),
  z.object({
    action: z.literal("create_tutor"),
    applicationId: dossierId,
    firstName: z.string().trim().min(1, "Le prénom du tuteur est requis.").max(80),
    lastName: z.string().trim().min(1, "Le nom du tuteur est requis.").max(80),
    email: z.string().trim().toLowerCase().email("L'e-mail professionnel n'est pas valide.").max(240),
    jobTitle: optionalText(120),
  }),
  z.object({
    action: z.literal("set_tutor"),
    applicationId: dossierId,
    tutorId: z.string().trim().min(1, "Tuteur requis.").max(80, "Tuteur invalide."),
  }),
  z.object({
    action: z.literal("resend_code"),
    applicationId: dossierId,
    tutorId: z.string().trim().min(1, "Tuteur requis.").max(80, "Tuteur invalide."),
  }),
]);

export const accountMutationSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("link"),
    applicationId: dossierId,
    profileId: z.string().trim().min(1, "Compte requis.").max(80, "Compte invalide."),
    confirmNoMatch: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("unlink"),
    applicationId: dossierId,
  }),
]);

export const accountSearchSchema = z.object({
  applicationId: dossierId,
  q: z.string().trim().min(2, "Saisissez au moins 2 caractères.").max(80),
});

export const CFA_STAFF_DOCUMENT_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

const MIME_ALIASES: Record<string, string> = {
  "image/jpg": "image/jpeg",
  "image/pjpeg": "image/jpeg",
  "image/x-png": "image/png",
  "application/x-pdf": "application/pdf",
};

const MIME_BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

const ALLOWED_MIME = new Set<string>(CFA_STAFF_DOCUMENT_MIMES);

function fileExtension(fileName: string): string {
  return fileName.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ?? "";
}

/** Le sélecteur macOS envoie souvent un type vide, text/plain ou octet-stream pour un PDF. */
export function resolveCfaDocumentMime(fileName: string, fileType: string): string {
  const ext = fileExtension(fileName);
  const fromExt = MIME_BY_EXT[ext];
  const raw = fileType.trim().toLowerCase().split(";")[0]?.trim() ?? "";
  const aliased = MIME_ALIASES[raw] ?? raw;
  if (ext === "pdf" || aliased.includes("pdf")) return "application/pdf";
  if (fromExt && (!aliased || aliased === "application/octet-stream" || !ALLOWED_MIME.has(aliased))) {
    return fromExt;
  }
  return aliased || fromExt || "";
}

export function asUploadFile(value: FormDataEntryValue | File | null | undefined): File | null {
  if (!value || typeof value !== "object") return null;
  if (typeof (value as Blob).arrayBuffer !== "function") return null;
  const size = Number((value as Blob).size ?? 0);
  if (!Number.isFinite(size) || size <= 0) return null;
  if (typeof File !== "undefined" && value instanceof File) return value;
  const name = "name" in value && typeof value.name === "string" && value.name ? value.name : "document.pdf";
  const type = "type" in value && typeof value.type === "string" ? value.type : "";
  return new File([value as Blob], name, { type });
}

export const documentUploadSchema = z.object({
  id: dossierId,
  label: z.string().trim().min(1, "Nom de pièce requis.").max(240, "Le nom de la pièce est trop long."),
  kind: z.string().trim().max(80).optional(),
  fileName: z.string().trim().min(1, "Fichier requis.").max(240),
  fileSize: z
    .number()
    .positive("Fichier requis.")
    .max(50 * 1024 * 1024, "Fichier supérieur à 50 Mo."),
  fileType: z.enum(CFA_STAFF_DOCUMENT_MIMES, {
    error: "Formats acceptés : PDF, Word, JPG, PNG ou HEIC.",
  }),
});

export const ACCESS_CODE_DIGITS = 8;
